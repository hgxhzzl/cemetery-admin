// 管理费形态（墓位管理期，数据表 adminfee）视图逻辑：自原独立「收管理费」页迁入墓位业务页（20261203 入口迁移）
// 交互参照联系人形态（useContactsForm）：三视图 list/add/modify，记录列表在列表视图内以表格展示（表头“新增”、行内修改/删除），
// 墓位信息、卡片刷新、视图态由 deps 注入保持单向数据流；写操作统一走 gravePlotBusiness 自有接口 type=adminfee。
// 后端在收款事务内按费用链（链首自 20261213 为墓位管理开始日期 room.startDate 优先，尚未定锚才回落销售日期 → 最早下葬日）
// 重排该墓位全部收款起止日期并只同步 room.endDate（链尾）：room.startDate 仅由销售新建/管理期修改写入，下葬增删改完全不碰链，
// 前端起止日期仅作展示预览。
// ============================================================
import dayjs from 'dayjs';
import { MessagePlugin } from 'tdesign-vue-next';
import type { Ref } from 'vue';
import { computed, ref, watch } from 'vue';

import { getAdminfeeList } from '@/api/adminfee';
import { deleteGravePlotBusiness, insertGravePlotBusiness, updateGravePlotBusiness } from '@/api/gravePlotBusiness';
import type { AdminfeeModel } from '@/api/model/adminfeeModel';
import { getReceiptConfigForPrint } from '@/api/receiptConfig';
import { translate } from '@/locales';
import { useUserStore } from '@/store';
import { extractServerError } from '@/utils/apiError';
import { formatDate } from '@/utils/date';
import { logError } from '@/utils/logger';
import { openPrintTab, writeAndPrint } from '@/utils/printWindow';
import type { ReceiptConfigData, ReceiptData } from '@/utils/receipt';
import { buildReceiptHtml } from '@/utils/receipt';

import type { AdminfeeFormData, INITIAL_ROOM_DATA } from './constants';
import { INITIAL_ADMINFEE_DATA } from './constants';

// 管理费形态子视图态：list=列表视图（墓位信息+收款记录列表）/ add=新增收款（空表单）/ modify=修改收款（数据带入）
// / detail=收款详情（数据带入，整表只读不可修改） 20261203 新增（口径同 ContactsEditMode）20261217 增补 detail
export type AdminfeeEditMode = 'list' | 'add' | 'modify' | 'detail';

type RoomFormData = typeof INITIAL_ROOM_DATA;

/**
 * 管理费形态表单：记录列表拉取/回填、新增/修改/取消视图切换、电话数字过滤、结束日期派生、提交校验保存与票据打印。
 * 依赖当前墓位表单数据、视图态与卡片刷新函数，由页面注入以保持单向数据流。
 */
export const useAdminfeeForm = (deps: {
  // 当前墓位信息：新增/修改均针对该墓位；起止日期只读展示、续费起始日取 room.endDate
  formRoomData: Ref<RoomFormData>;
  // 管理费形态子视图态：进入新增/修改视图与提交/取消回列表均由本逻辑置位
  adminfeeEditMode: Ref<AdminfeeEditMode>;
  // 卡片列表刷新（提交/删除成功后刷新墓位卡片，管理期与状态外框随之更新）
  getRoomData: () => Promise<unknown>;
  // 卡片刷新后回填本页管理期起止日期（可选）：后端在收款/收款删除事务内重排费用链并回写 room.endDate（不再写 startDate），
  // 不回填会让同一形态内的下一次“新增”仍以进入时的旧到期日作为起始日 20261203 补充
  syncRoomPeriod?: () => void;
}) => {
  const { formRoomData, adminfeeEditMode, getRoomData, syncRoomPeriod } = deps;

  // 管理费收款表单数据（adminfee 表字段，独立于业务登记表单）
  const formAdminfeeData = ref<AdminfeeFormData>({ ...INITIAL_ADMINFEE_DATA });
  // 该墓位全部活动收款记录（后端按 idAdminfee DESC 排序，[0] 为最新）
  const adminfeeRecords = ref<AdminfeeModel[]>([]);
  // 新建提交成功后置灰确认按钮防重复提交，重新进入表单时重置 20260922 规则沿用
  const feeSubmitted = ref(false);
  // 收款记录审计字段：票据打印用（收款人栏取操作人、编号前缀取创建日期），不随表单提交 20260922 规则沿用
  const feeRecordAudit = ref<{ operator: string; createDate: string }>({ operator: '', createDate: '' });

  const userStore = useUserStore();

  // 缴费年限下拉候选：取当前登录操作员 operator.termYears（逗号分隔串），拆分为数字选项；
  // 兼容全角逗号并去空白/非数，避免脏字符使选项为空（拆分口径同原收管理费页）20261017 规则沿用
  const termYearsOptions = computed(() =>
    String(userStore.termYears ?? '')
      .split(/[,，]/)
      .map((item) => item.trim())
      .filter((item) => item !== '')
      .map((item) => Number(item))
      .filter((num) => Number.isFinite(num))
      .map((num) => ({ value: num, label: String(num) })),
  );

  const resetAdminfeeForm = (idRoom = 0) => {
    feeSubmitted.value = false;
    formAdminfeeData.value = { ...INITIAL_ADMINFEE_DATA, idRoom };
    // 重置审计字段，新建模式无记录可打印旧值
    feeRecordAudit.value = { operator: '', createDate: '' };
  };

  // 结束日期 = 开始日期顺延缴费年限年；开始日期或年限变化时自动重算
  // （年限为 0 时等于开始日期，即新建时两框初始相等）20260909 规则沿用
  const recomputeEndDate = () => {
    const start = formAdminfeeData.value.startDate;
    const years = Number(formAdminfeeData.value.termYears) || 0;
    formAdminfeeData.value.endDate = start ? dayjs(start).add(years, 'year').format('YYYY-MM-DD') : '';
  };
  watch(() => [formAdminfeeData.value.startDate, formAdminfeeData.value.termYears], recomputeEndDate);

  // 拉取该墓位活动收款记录列表（后端倒序最新在前）
  const loadAdminfeeRecords = async (idRoom: number) => {
    try {
      const { list } = await getAdminfeeList(idRoom);
      adminfeeRecords.value = list ?? [];
    } catch (e) {
      logError(e);
      MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
    }
  };

  // 收款新增/修改/删除成功后：刷新卡片与收款记录列表并回到列表视图，连续操作无需重新进入
  const refreshAdminfeeStay = async () => {
    await getRoomData();
    syncRoomPeriod?.();
    adminfeeEditMode.value = 'list';
    await loadAdminfeeRecords(formRoomData.value.idRoom);
  };

  // 用收款记录回填编辑表单（adminfee 表字段，起止日期库中为 datetime，归一为 yyyy-MM-dd）
  const fillAdminfeeForm = (record: AdminfeeModel) => {
    formAdminfeeData.value = {
      idAdminfee: record.idAdminfee,
      idRoom: record.idRoom,
      payer: record.payer ?? '',
      payePrhone: record.payePrhone ?? '',
      payerIDCard: record.payerIDCard ?? '',
      payAmount: record.payAmount ?? 0,
      startDate: formatDate(record.startDate),
      endDate: formatDate(record.endDate),
      termYears: record.termYears ?? 0,
      remark: record.remark ?? '',
    };
    // 收款人栏取操作人、编号前缀取 yyyymm(创建日期)
    feeRecordAudit.value = { operator: record.operator ?? '', createDate: record.createDate ?? '' };
  };

  // 操作列“修改”：回填该收款记录并进入修改视图（隐藏记录列表，数据带入）
  const onModifyAdminfeeRecord = (record: AdminfeeModel) => {
    fillAdminfeeForm(record);
    feeSubmitted.value = false;
    adminfeeEditMode.value = 'modify';
  };

  // 操作列“详情”：与修改同样回填该收款记录，仅视图态置为 detail——
  // 页面据此把整表置为只读并隐藏确认提交（返回/票据打印仍可用），字段与布局与修改视图完全一致 20261217 新增
  const onDetailAdminfeeRecord = (record: AdminfeeModel) => {
    fillAdminfeeForm(record);
    feeSubmitted.value = false;
    adminfeeEditMode.value = 'detail';
  };

  // 表头“新增”：清空收款表单并进入新增视图，保持当前墓位；
  // 开始/结束日期初始值取“墓位信息-结束日期”（上一次管理期到期日，续费从该日接续），两框初始相等；
  // room.endDate 为空时回退 room.startDate（销售提交即按销售日期写入两者，20261212 改锚），
  // 后端收款事务仍以解析出的链首（20261213 起为 room.startDate 优先）锚定整链重排，本值仅作展示预览 20261203 规则沿用 20261213 改锚
  const handleClickAdminfeeAdd = () => {
    resetAdminfeeForm(formRoomData.value.idRoom);
    formAdminfeeData.value.startDate =
      formatDate(formRoomData.value.endDate) || formatDate(formRoomData.value.startDate);
    recomputeEndDate();
    adminfeeEditMode.value = 'add';
  };

  // 取消（收款新增/修改/详情视图）：退出并回到列表视图（含收款记录列表）
  const onCancelAdminfee = () => {
    adminfeeEditMode.value = 'list';
  };

  // 付款人电话仅允许数字、最长 11 位：输入时过滤非数字字符并截断，防止字母/符号混入
  const onPayePrhoneChange = (value: string | number) => {
    formAdminfeeData.value.payePrhone = String(value ?? '')
      .replace(/\D/g, '')
      .slice(0, 11);
  };

  // 收款登记提交：idAdminfee 为 0 走新增，否则走修改；
  // 新增成功后停留表单页并置灰确认按钮（便于打印票据），同时刷新记录列表与卡片，点“取消”回列表可见新记录
  const saveAdminfee = async () => {
    const { idAdminfee, idRoom, payer, payePrhone, payerIDCard, payAmount, startDate, endDate, termYears, remark } =
      formAdminfeeData.value;
    if (payer === '') {
      return MessagePlugin.warning(translate('pages.adminfee.payerPlaceholder'));
    }
    if (!payePrhone || String(payePrhone).trim() === '') {
      return MessagePlugin.warning(translate('pages.adminfee.payePrhonePlaceholder'));
    }
    if (!/^\d{11}$/.test(String(payePrhone).trim())) {
      return MessagePlugin.warning(translate('pages.adminfee.payePrhoneLengthPlaceholder'));
    }
    if (!payAmount || Number(payAmount) <= 0) {
      return MessagePlugin.warning(translate('pages.adminfee.payAmountPlaceholder'));
    }
    if (!termYears || Number(termYears) <= 0) {
      return MessagePlugin.warning(translate('pages.adminfee.termYearsPlaceholder'));
    }
    // 开始日期取不到即该墓位还没有任何链首来源（管理期未定锚、无销售、无下葬）：后端会退到无锚分支直写，
    // 起止全靠人工值，故在前端拦住空值提交（文案原为“无下葬记录不可收款”，20261212 改锚后不再成立）
    if (!startDate) {
      return MessagePlugin.warning(translate('pages.adminfee.noStartDatePrompt'));
    }
    const payload = {
      idRoom,
      payer: payer.trim(),
      payePrhone: String(payePrhone).trim(),
      payerIDCard: payerIDCard.trim(),
      payAmount: Number(payAmount),
      startDate,
      endDate,
      termYears: Number(termYears),
      remark,
      type: 'adminfee' as const,
    };
    try {
      if (idAdminfee === 0) {
        await insertGravePlotBusiness(payload);
        MessagePlugin.success(translate('operate.createdSuccessPrompt'));
        await getRoomData();
        // 刷新后的卡片行带回新链尾日期，同步本页管理期展示（停留在表单视图打印票据时也保持最新）
        syncRoomPeriod?.();
        await loadAdminfeeRecords(idRoom);
        feeSubmitted.value = true;
      } else {
        // 修改收款：idAdminfee 非 0 走更新接口（后端按 idAdminfee 归属校验后整链重排）
        await updateGravePlotBusiness({ ...payload, idAdminfee });
        MessagePlugin.success(translate('operate.modifySuccessPrompt'));
        await getRoomData();
        // 修改可能改变整链顺延结果（后端重排）,同样按刷新后的卡片行回填管理期 20261203 补充
        syncRoomPeriod?.();
        await loadAdminfeeRecords(idRoom);
      }
    } catch (e) {
      logError(e);
      // 优先回显后端具体拒绝原因（如缴费年限非法、记录归属不符），无则回退通用失败文案
      MessagePlugin.error(
        extractServerError(e) ||
          (idAdminfee === 0 ? translate('operate.createdFailedPrompt') : translate('operate.modifyFailedPrompt')),
      );
    }
  };

  // 删除收款记录：按 idAdminfee 软删，后端事务内按费用链重排剩余记录并回写 room 起止日期；
  // 成功后刷新卡片与记录列表并回到列表视图（由页面确认弹窗调用）
  const removeAdminfeeRecord = async (idRoom: number, idAdminfee: number) => {
    await deleteGravePlotBusiness({ idRoom, type: 'adminfee', idAdminfee });
    await refreshAdminfeeStay();
  };

  // 打印票据：校验付款人与金额后，点击手势内同步打开空白新标签页（原系统页不动），
  // 查询收据配制后把完整管理费票据文档直接写入新标签页并唤起打印对话框 20260922 规则沿用
  const printAdminfeeReceipt = async () => {
    const { payer, payAmount, startDate, endDate } = formAdminfeeData.value;
    if (payer === undefined || String(payer).trim() === '') {
      return MessagePlugin.warning(translate('pages.adminfee.payerPlaceholder'));
    }
    if (!payAmount || Number(payAmount) <= 0) {
      return MessagePlugin.warning(translate('pages.adminfee.payAmountPlaceholder'));
    }
    const printWindow = openPrintTab();
    if (!printWindow) {
      return MessagePlugin.warning(translate('pages.adminfee.printBlockedPrompt'));
    }
    const data: ReceiptData = {
      payer: String(payer).trim(),
      realPriceString: String(payAmount),
      // 收款人栏取收款记录操作人（修改回填），新建未保存时回退当前登录操作员
      payee: feeRecordAudit.value.operator.trim() || String(userStore.userName ?? ''),
      // 票据编号前缀取收款创建日期，新建未保存时为空由工具回退当天日期
      createDate: feeRecordAudit.value.createDate,
      region: String(formRoomData.value.region ?? ''),
      park: String(formRoomData.value.park ?? ''),
      yNum: String(formRoomData.value.yNum ?? ''),
      xNum: String(formRoomData.value.xNum ?? ''),
      userName: String(userStore.userName ?? ''),
      // 管理费票据扩展：编号后缀取墓位编号、起止日期行取收款起止日期
      serialNo: String(formRoomData.value.serialNo ?? ''),
      startDate: String(startDate ?? ''),
      endDate: String(endDate ?? ''),
    };
    // 收据配制（标题前缀/地址/电话）：读取失败回退空值不阻断打印
    let config: ReceiptConfigData = { prefix: '', phone: '', address: '' };
    try {
      const { list } = await getReceiptConfigForPrint(data.region);
      const item = list?.[0];
      if (item) {
        config = { prefix: item.prefix ?? '', phone: item.phone ?? '', address: item.address ?? '' };
      }
    } catch (e) {
      logError(e);
    }
    writeAndPrint(printWindow, buildReceiptHtml(data, config, 'adminfee'));
  };

  return {
    formAdminfeeData,
    adminfeeRecords,
    feeSubmitted,
    termYearsOptions,
    resetAdminfeeForm,
    loadAdminfeeRecords,
    refreshAdminfeeStay,
    handleClickAdminfeeAdd,
    onModifyAdminfeeRecord,
    onDetailAdminfeeRecord,
    onCancelAdminfee,
    onPayePrhoneChange,
    saveAdminfee,
    removeAdminfeeRecord,
    printAdminfeeReceipt,
  };
};
