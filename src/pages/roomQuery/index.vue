<template>
  <!-- 参照销售查询页骨架：单根 div + 列表(常驻挂载)/详情(v-if) 视图切换 20260924 新增 -->
  <div>
    <!-- 列表页面开始：列表始终挂载，详情显示时用 list-view-hidden 高度塌陷+不可见，
      不用 v-show(display:none)：display:none 会使表格尺寸归零，TDesign 表格内部 ResizeObserver
      在隐藏期间以 0 尺寸刷新固定列偏移与表头 sticky 状态，返回列表后 200ms 延迟修正期间列表错位晃动 20260924 新增 -->
    <div :class="{ 'list-view-hidden': isDetailShow }">
      <t-card class="cms-query-list-card-container" :bordered="false">
        <!-- 筛选条件分两行：第一行区域/园区/销售日期与查询/导出按钮（恢复最初公共样式），第二行关键词 20260924 修改 -->
        <t-form
          class="cms-query-filter-form cms-query-filter-form-roomquery"
          :data="formData"
          :label-width="QUERY_FORM_LABEL_WIDTH"
          colon
          @submit="onSubmit"
        >
          <div class="cms-query-filter-row cms-query-filter-row-fixed-three">
            <t-form-item
              :label="t('pages.roomQuery.region')"
              name="region"
              class="cms-filter-item cms-filter-item-query cms-filter-item-basic"
            >
              <t-select
                v-model="formData.region"
                class="cms-filter-control"
                :options="regionOptions"
                :placeholder="t('pages.roomQuery.regionPlaceholder')"
                @change="onRegionChange"
              />
            </t-form-item>

            <t-form-item
              :label="t('pages.roomQuery.park')"
              name="park"
              class="cms-filter-item cms-filter-item-query cms-filter-item-basic"
            >
              <t-select
                v-model="formData.park"
                class="cms-filter-control"
                :options="parkOptions"
                :placeholder="t('pages.roomQuery.parkPlaceholder')"
                clearable
              />
            </t-form-item>

            <t-form-item
              :label="t('pages.roomQuery.saleDate')"
              name="dateRange"
              class="cms-filter-item cms-filter-item-query cms-filter-item-date-range"
            >
              <t-date-range-picker
                v-model="formData.dateRange"
                class="cms-filter-control"
                mode="date"
                clearable
                :placeholder="[t('pages.roomQuery.startDatePlaceholder'), t('pages.roomQuery.endDatePlaceholder')]"
              />
            </t-form-item>

            <div class="cms-query-operation-container">
              <t-button theme="primary" type="submit">{{ t('operate.query') }}</t-button>
              <!-- 导出当前条件下全部数据：循环分页拉取后生成 CSV 文件下载 20260924 新增 -->
              <t-button theme="default" :loading="exporting" @click="handleExport">{{ t('operate.export') }}</t-button>
            </div>
          </div>

          <!-- 第二行：关键词输入框独占一行（标题继承 t-form 公共 label-width 84px，与区域/园区标题一致）20260924 修改 -->
          <div class="cms-query-filter-row cms-query-filter-row-second">
            <t-form-item
              :label="t('pages.roomQuery.keyword')"
              name="keyword"
              class="cms-filter-item cms-filter-item-query cms-filter-item-keyword"
            >
              <!-- 关键词可查字段清单较长（输入框有 420px，placeholder 铺不下会被裁切），
                   20261207 改为：框内只留短提示，完整清单悬停浮层展示 20261207 新增 -->
              <t-tooltip
                :content="t('pages.roomQuery.keywordTip')"
                placement="top"
                :overlay-style="KEYWORD_TOOLTIP_STYLE"
              >
                <t-input
                  v-model="formData.keyword"
                  class="cms-filter-control"
                  :placeholder="t('pages.roomQuery.keywordPlaceholder')"
                  clearable
                />
              </t-tooltip>
            </t-form-item>

            <!-- 预定/销售/下葬/迁出状态多选框：四对已/未复选框（已销售默认勾选）；每个勾选项各自成一组按 room 状态列过滤，
                 所有勾中组取交集(同时满足全部勾选状态才纳入)，全部不勾则状态维度不限；同一维度的已/未两项互补，
                 同时勾选会恒为空结果 20260924 新增 20261012 扩为四对并改为并集 20261212 改为交集 -->
            <div class="cms-query-filter-status-group">
              <t-checkbox v-model="formData.reserved">{{ t('statusType.reserveStatusEnum.reserved') }}</t-checkbox>
              <t-checkbox v-model="formData.unreserved">{{ t('statusType.reserveStatusEnum.unreserved') }}</t-checkbox>
              <t-checkbox v-model="formData.sold">{{ t('statusType.saleStatusEnum.sold') }}</t-checkbox>
              <t-checkbox v-model="formData.unsold">{{ t('statusType.saleStatusEnum.unsold') }}</t-checkbox>
              <t-checkbox v-model="formData.buried">{{ t('statusType.intoStatusEnum.buried') }}</t-checkbox>
              <t-checkbox v-model="formData.notBuried">{{ t('statusType.intoStatusEnum.incomplet') }}</t-checkbox>
              <t-checkbox v-model="formData.out">{{ t('statusType.transferOutStatusEnum.out') }}</t-checkbox>
              <t-checkbox v-model="formData.notOut">{{ t('statusType.transferOutStatusEnum.notOut') }}</t-checkbox>
            </div>
          </div>
        </t-form>

        <!-- 列表表格加 .cms-query-table 类：供 min-width mixin 精准命中，避免穿透详情表格 20260924 新增 -->
        <!-- 查询区两行（其他查询页为一行）：高度多占约 44px（12px 行距+32px 控件高），表格区最大高度相应扣减 20260924 修改 -->
        <t-table
          ref="tableRef"
          class="cms-query-table"
          :data="data"
          :columns="COLUMNS"
          row-key="idRoom"
          table-layout="fixed"
          max-height="calc(100vh - 422px)"
          :bordered="false"
          lazy-load
          stripe
          @scroll="onTableScroll"
        >
          <template #createDate="{ row }">
            {{ formatDate(row.createDate) }}
          </template>
          <!-- 预定人信息：20261204 与联系人列同口径——姓名定宽 4 个汉字（不足留白、超长省略）后接电话，姓名在前；
               销售成交后预定记录软删即为空，一穴只有一条活动预定，故不加 "..."、不弹浮层 20261129 新增 20261204 改格式 -->
          <template #reserver="{ row }">
            <span class="cms-namephone-cell">
              <span class="cms-namephone-name">{{ formatFixedName(row.liaison) }}</span>
              <span class="cms-namephone-phone">{{ trimPhone(row.liaisonPhone) }}</span>
            </span>
          </template>
          <!-- 购墓人：20261204 与联系人列同口径——姓名定宽 4 个汉字 + 购墓人电话（sale.payerPhone，取最新活动销售记录）20261204 改格式 -->
          <template #buyer="{ row }">
            <span class="cms-namephone-cell">
              <span class="cms-namephone-name">{{ formatFixedName(row.buyer) }}</span>
              <span class="cms-namephone-phone">{{ trimPhone(row.payerPhone) }}</span>
            </span>
          </template>
          <!-- 销售金额：千分位展示，写法同销售查询页 realPrice 插槽（20261011 新增） -->
          <template #realPrice="{ row }">
            {{ formatPrice(row.realPrice) }}
          </template>
          <!-- 联系人：姓名定宽 4 个汉字（不足留白、超长省略），后接 11 位电话；有第二个联系人时末尾加 "..."；
               多于 1 个联系人时整格悬停浮层列出全部联系人（首个联系人已完整展示，单联系人不再弹浮层）20261204 新增 -->
          <template #contacts="{ row }">
            <t-tooltip
              v-if="row.contactsCount > 1 && row.contactsAll"
              :content="row.contactsAll"
              :overlay-style="CONTACT_TOOLTIP_STYLE"
            >
              <span class="cms-namephone-cell">
                <span class="cms-namephone-name">{{ formatFixedName(row.contacts) }}</span>
                <span class="cms-namephone-phone">{{ trimPhone(row.contactsPhone) }}</span>
                <span v-if="row.contactsCount > 1" class="cms-namephone-more">...</span>
              </span>
            </t-tooltip>
          </template>
          <template #op="{ row }">
            <t-link theme="primary" @click="handleClickDetail(row)">
              {{ t('operate.detail') }}
            </t-link>
          </template>
        </t-table>
        <!-- 底部信息行：左侧记录总数，右侧滚动加载状态，与销售查询页一致 20260924 新增 -->
        <div v-if="pagination.total > 0" class="cms-query-summary">
          <div class="cms-query-summary-left">
            <span>{{ translate('operate.total') }}{{ pagination.total }}{{ translate('operate.records') }}</span>
          </div>
          <span v-if="loading" class="cms-query-summary-status">{{ t('pages.roomQuery.loading') }}</span>
          <span v-else-if="!hasMore" class="cms-query-summary-status">{{ t('pages.roomQuery.noMore') }}</span>
        </div>
      </t-card>
    </div>
    <!-- 列表页面结束 -->

    <!-- 详情页面开始：与销售查询页共用 room-detail 组件 20260924 新增 -->
    <room-detail
      v-if="isDetailShow"
      :room="detailRoom"
      :reserve="detailReserve"
      :sale="detailSale"
      :buried="detailBuried"
      :adminfees="detailAdminfees"
      :contacts="detailContacts"
      :transfer-out="detailTransferOut"
      @close="ClickDetailClose"
    />
    <!-- 详情页面结束 -->
  </div>
</template>
<script lang="ts">
export default {
  name: 'RoomQuery',
};
</script>
<script setup lang="ts">
import type { PrimaryTableCol, TableRowData } from 'tdesign-vue-next';
import { computed, nextTick, onActivated, onMounted, ref } from 'vue';

import type { ListParkModel, SelectModel } from '@/api/model/parkModel';
import { getParkList, getRegionList } from '@/api/park';
import type { RoomQueryModel } from '@/api/roomQuery';
import { getRoomQueryList } from '@/api/roomQuery';
import RoomDetail from '@/components/room-detail/index.vue';
import { QUERY_FORM_LABEL_WIDTH } from '@/constants';
import {
  useInfiniteScrollQuery,
  useLayoutScrollRestore,
  useRoomDetail,
  useTabCacheName,
  useTableScrollRestore,
} from '@/hooks';
import { t, translate } from '@/locales';
import { exportCsv } from '@/utils/csv';
import { formatDate } from '@/utils/date';
import { formatPrice } from '@/utils/format';
import { logError } from '@/utils/logger';

// ============================================================
// 墓位信息查询页：参照销售查询页骨架，筛选查询 + 明细分页 + 公共详情 20260924 新增
// ============================================================

// ==================== 通用：视图切换 ====================
// 向 tab 记录登记组件真实 name：路由 name 为小写 roomQuery，与组件名不一致，
// 不登记则 keep-alive 无法缓存本页，切换路由时 out-in 过渡会卡死导致其它页面打不开 20260924 新增
useTabCacheName('RoomQuery');

// 视图互斥显示：列表 / 详情。仅详情态需响应式：列表始终挂载，
// 详情显示时列表通过 list-view-hidden 高度塌陷隐藏，无需单独的列表态标记 20260924 新增
const isDetailShow = ref(false);

// ==================== 列表：筛选与表格 ====================
// 姓名 + 电话三列（联系人/预定人/购墓人）共用的定展示格式 20261204 定：
// 姓名占 4 个汉字宽（不足留白、超过 4 字末尾逐字让位给 …）+ 电话，联系人多于 1 个时末尾加 "..."；
// 宽度按“汉字 2、其它字符 1”折算（4 个汉字 = 8 个单位）；
// 单元格内用定宽 4em 的姓名 span 对齐电话（比例字体下半角空格补不齐），CSV 用空格补齐同样宽度。
const NAME_WIDTH_UNITS = 8;
const NAME_ELLIPSIS_UNITS = 2;
// 联系人悬停浮层：仅多于 1 个联系人时出现（列出全部联系人，含被省略的姓名全文）；
// 内容可能很长，限宽 320px 折行，避免浮层横向拉满 20261204 新增
// Record<string, string> 对应 TDesign 浮层的 Styles 类型（CSSProperties 缺索引签名，直接传入会报类型不兼容）
const CONTACT_TOOLTIP_STYLE: Record<string, string> = {
  maxWidth: '320px',
  whiteSpace: 'normal',
  wordBreak: 'break-all',
};
// 关键词可查字段清单的悬停浮层：同样限宽 320px 折行（清单用「 / 」分隔，break-all 会把字段名拆行，
// 改用按词换行使字段名保持完整）20261207 新增
const KEYWORD_TOOLTIP_STYLE: Record<string, string> = {
  maxWidth: '320px',
  whiteSpace: 'normal',
  wordBreak: 'normal',
};
const charWidth = (char: string) => (char.codePointAt(0)! > 0xff ? 2 : 1);

// 姓名截断：放不下 4 个汉字宽时，末尾逐字让位给省略号（仍占 4 个汉字宽，如“欧阳娜娜娜”→“欧阳娜…”）
const formatFixedName = (name?: string | null) => {
  const chars = Array.from((name ?? '').trim());
  let width = chars.reduce((total, char) => total + charWidth(char), 0);
  if (width <= NAME_WIDTH_UNITS) {
    return chars.join('');
  }
  let excess = width + NAME_ELLIPSIS_UNITS - NAME_WIDTH_UNITS;
  while (excess > 0) {
    const char = chars.pop();
    if (char === undefined) {
      break;
    }
    width -= charWidth(char);
    excess = width + NAME_ELLIPSIS_UNITS - NAME_WIDTH_UNITS;
  }
  return `${chars.join('')}…`;
};

const trimPhone = (phone?: string | null) => (phone ?? '').trim();

// 三列导出用文本：姓名按 4 个汉字宽补空格，再拼电话与可选的 "..."（无姓名时不补空格）
const formatNamePhoneText = (name?: string | null, phone?: string | null, more = false) => {
  const fixedName = formatFixedName(name);
  const phoneText = trimPhone(phone);
  if (!fixedName && !phoneText) {
    return '';
  }
  const nameWidth = Array.from(fixedName).reduce((total, char) => total + charWidth(char), 0);
  const padding = ' '.repeat(Math.max(NAME_WIDTH_UNITS - nameWidth, 0));
  return `${fixedName}${padding}${phoneText}${more ? '...' : ''}`.trimEnd();
};

// 列宽调整：每列足够展示完整内容，容器不足时横向滚动而非压缩 20260924 新增
const COLUMNS: PrimaryTableCol<TableRowData>[] = [
  // TDesign 内置序号列：当前页内从 1 自动递增，固定在左侧便于横向滚动时可见 20260924 新增
  { title: translate('pages.roomQuery.index'), width: 64, align: 'center', colKey: 'serial-number', fixed: 'left' },
  { title: translate('pages.roomQuery.region'), align: 'left', width: 110, colKey: 'region', ellipsis: true },
  { title: translate('pages.roomQuery.park'), align: 'left', width: 200, colKey: 'park', ellipsis: true },
  { title: translate('pages.roomQuery.xyNumber'), width: 130, colKey: 'xyNumber', ellipsis: true },
  // 编号（room.serialNo）：20261207 新增，插在预定人信息之前；同区内唯一且可空，未编号时为空串，
  // 不套用姓名/电话的定宽格式，因此与普通文本列一致靠 ellipsis 省略
  { title: translate('pages.roomQuery.serialNo'), width: 120, colKey: 'serialNo', ellipsis: true },
  // 预定人信息簇：位于墓位编号、编号之后、销售信息（购墓人等）之前，取墓位活动预定记录；
  // 20261204 与联系人列同口径：姓名定宽 4 个汉字 + 电话（姓名在前，由脚本截断，不需 ellipsis）20261129 新增 20261204 改格式
  { title: translate('pages.roomQuery.reserver'), width: 200, colKey: 'reserver' },
  // 购墓人：20261204 与联系人列同口径，姓名 + 购墓人电话（sale.payerPhone）；姓名超长由脚本省略
  { title: translate('pages.roomQuery.buyer'), width: 200, colKey: 'buyer' },
  // 销售金额（sale.realPrice）：跟在购墓人后、销售日期前凑成销售信息簇，右对齐同销售查询页；
  // 未销售墓位无活动销售记录，该列为空 20261011 新增
  { title: translate('pages.roomQuery.realPrice'), width: 120, align: 'right', colKey: 'realPrice' },
  { title: translate('pages.roomQuery.createDate'), width: 120, colKey: 'createDate' },
  { title: translate('pages.roomQuery.deceased'), width: 120, colKey: 'deceased', ellipsis: true },
  // 联系人列：20261204 定格式——姓名占 4 个汉字宽（不足留白、超长省略）+ 11 位电话，有第二个联系人时末尾加 "..."；
  // 姓名定宽 4em、电话约 11 位宽，列宽取 200 即可容纳，不再需要 ellipsis 省略与悬停
  { title: translate('pages.roomQuery.contacts'), width: 200, colKey: 'contacts' },
  // 备注列（room.remark）：位于联系人之后、操作列之前，过长省略展示 20261003 新增
  { title: translate('pages.roomQuery.remark'), align: 'left', width: 200, colKey: 'remark', ellipsis: true },
  {
    title: translate('operate.operation'),
    align: 'left',
    fixed: 'right',
    width: 80,
    colKey: 'op',
  },
];

interface FormData {
  region: string;
  park: string;
  dateRange: string[];
  keyword: string;
  // 预定/销售/下葬/迁出状态多选：四对已/未布尔，true 为勾选；已销售默认勾选（只看已销售），其余默认不勾（不过滤）20260924 新增 20261012 扩为四对
  reserved: boolean;
  unreserved: boolean;
  sold: boolean;
  unsold: boolean;
  buried: boolean;
  notBuried: boolean;
  out: boolean;
  notOut: boolean;
}

const searchForm: FormData = {
  region: '',
  park: '',
  // 时间段默认空值：不限销售日期 20260924 修改
  dateRange: [],
  keyword: '',
  reserved: false,
  unreserved: false,
  sold: true,
  unsold: false,
  buried: false,
  notBuried: false,
  out: false,
  notOut: false,
};

// 区域初值在区域列表加载后默认选第一项（本页菜单不在区域三级菜单下，路由不下发 region）20260925 修改,
const formData = ref<FormData>({ ...searchForm });
const tableRef = ref();
const dataRegionList = ref<Array<SelectModel>>([]);
const dataParkList = ref<Array<ListParkModel>>([]);

// 无限滚动加载状态机（分页/防抖/到底追加/查询重置滚动归零）收敛于公共 useInfiniteScrollQuery 20260924 新增
const { data, pagination, loading, hasMore, fetchData, onSubmit, handleScroll } =
  useInfiniteScrollQuery<RoomQueryModel>(
    (current, pageSize) => getRoomQueryList(getQueryParams(current, pageSize)),
    tableRef,
  );

// ==================== 表格滚动位置保持（tab 切换往返） ====================
// t-table 内容区(.t-table__content)滚动位置的记录/恢复收敛于 useTableScrollRestore（四轮 P2-1 20261022）
const { onTableScroll, restoreTableScroll } = useTableScrollRestore(tableRef, handleScroll);

onActivated(() => {
  // 列表视图且有数据时才恢复；详情视图不处理
  if (isDetailShow.value || !data.value.length) {
    return;
  }
  restoreTableScroll();
});

const regionOptions = computed(() => dataRegionList.value.map((item) => ({ value: item.value, label: item.label })));

// 园区下拉随所选区域联动过滤（区域接口 value 即区域名）20260924 新增
const parkOptions = computed(() => {
  const { region } = formData.value;
  if (!region) {
    return dataParkList.value.map((item) => ({ value: item.value, label: item.label }));
  }
  return dataParkList.value
    .filter((item) => item.region === region)
    .map((item) => ({ value: item.value, label: item.label }));
});

// 当前筛选条件查询参数：列表分页与全量导出共用，避免两处条件拼装不一致 20260924 新增
const getQueryParams = (current: number, pageSize: number) => {
  const [startDate, endDate] = formData.value.dateRange || [];
  return {
    region: formData.value.region,
    park: formData.value.park,
    startDate,
    endDate,
    // 关键词：按墓区编号/编号/购墓人/联系人/电话/安葬者/备注拼串包含查找，为空时后端不拼接该条件 20260924 新增 20261003 加备注 20261207 加编号
    keyword: formData.value.keyword,
    // 预定/销售/下葬/迁出状态多选：8 个布尔全量下发，后端按每个勾选项单独成组再取交集 20260924 新增 20261012 扩为四对并改为并集 20261212 改为交集
    reserved: formData.value.reserved,
    unreserved: formData.value.unreserved,
    sold: formData.value.sold,
    unsold: formData.value.unsold,
    buried: formData.value.buried,
    notBuried: formData.value.notBuried,
    out: formData.value.out,
    notOut: formData.value.notOut,
    current,
    pageSize,
  };
};

// ==================== 列表：导出 ====================
// 导出进行中标记：防止重复点击并发拉取 20260924 新增
const exporting = ref(false);

// 导出当前筛选条件下的全部数据：分页拉取与 CSV 生成收敛于公共 exportCsv 20260924 新增
const handleExport = async () => {
  if (exporting.value) {
    return;
  }
  exporting.value = true;
  try {
    // 表头与表格列一致：序号/区域/园区/墓位编号/编号/预定人/购墓人/销售金额/销售日期/安葬者/联系人/备注
    // 20260924 修改 20260926 修改 20261003 加备注 20261011 加销售金额 20261129 加预定人,
    // 20261204 预定人与购墓人改为与联系人同口径（姓名按 4 个汉字宽补齐 + 电话）,
    // 20261207 位置后加编号列（与列表同序，否则 CSV 列头会错位）
    await exportCsv<RoomQueryModel>({
      fileName: '墓位信息查询',
      headers: [
        translate('pages.roomQuery.index'),
        translate('pages.roomQuery.region'),
        translate('pages.roomQuery.park'),
        translate('pages.roomQuery.xyNumber'),
        translate('pages.roomQuery.serialNo'),
        translate('pages.roomQuery.reserver'),
        translate('pages.roomQuery.buyer'),
        translate('pages.roomQuery.realPrice'),
        translate('pages.roomQuery.createDate'),
        translate('pages.roomQuery.deceased'),
        translate('pages.roomQuery.contacts'),
        translate('pages.roomQuery.remark'),
      ],
      fetchPage: (current, pageSize) => getRoomQueryList(getQueryParams(current, pageSize)),
      // 序号从 1 连续编号；日期与列表一致格式化；销售金额导出原始数值（不千分位）便于 Excel 求和 20260924 修改 20261011 加销售金额,
      rowToLine: (row, index) => [
        index + 1,
        row.region,
        row.park,
        row.xyNumber,
        row.serialNo,
        formatNamePhoneText(row.liaison, row.liaisonPhone),
        formatNamePhoneText(row.buyer, row.payerPhone),
        row.realPrice,
        formatDate(row.createDate ?? undefined),
        row.deceased,
        formatNamePhoneText(row.contacts, row.contactsPhone, row.contactsCount > 1),
        row.remark,
      ],
    });
  } catch (e) {
    logError(e);
  } finally {
    exporting.value = false;
  }
};

// 切换区域时清空园区选择，避免园区与区域不匹配 20260924 新增
const onRegionChange = () => {
  formData.value.park = '';
};

// ==================== 详情：与销售查询页共用 room-detail 组件 ====================
// 详情统一由 room-detail 组件展示，数据加载收敛于 useRoomDetail；滚动位置恢复收敛于 useLayoutScrollRestore 20260924 新增
const {
  detailRoom,
  detailReserve,
  detailSale,
  detailBuried,
  detailAdminfees,
  detailContacts,
  detailTransferOut,
  loadDetail,
  clearDetail,
} = useRoomDetail();
const { saveScrollTop, restoreScrollTop } = useLayoutScrollRestore();

// 点击行详情：拉取单条墓位数据与活动预定/销售/下葬记录后进入详情视图 20260924 新增
const handleClickDetail = async (row: RoomQueryModel) => {
  try {
    await loadDetail(row.idRoom);
    // 切换详情前记录外层滚动容器位置，返回列表时恢复：详情视图高度远大于列表，
    // 若返回时滚动位置被浏览器钳制到新最大值，列表会瞬间跳变 20260924 新增
    saveScrollTop();
    isDetailShow.value = true;
  } catch (e) {
    logError(e);
  }
};

// 详情关闭：清空详情数据并回到列表 20260924 新增
const ClickDetailClose = () => {
  clearDetail();
  isDetailShow.value = false;
  // 返回列表：恢复外层滚动位置，并立即重算表格固定列偏移/表头状态。
  // 不等 TDesign ResizeObserver 的 200ms 延迟修正，避免固定列错位回正造成的晃动 20260924 新增
  nextTick(() => {
    restoreScrollTop();
    tableRef.value?.refreshTable?.();
  });
};

// 区域下拉数据加载：加载后默认选中第一个区域作为初值（不可清除，用户可切换）20260925 修改,
const loadRegionOptions = async () => {
  try {
    const { list } = await getRegionList();
    dataRegionList.value = list;
    if (!formData.value.region && list.length > 0) {
      // 接口实际返回 tagName 字符串，SelectModel 类型声明为 number，转换后赋值 20260925 修改,
      formData.value.region = String(list[0].value);
    }
  } catch (e) {
    logError(e);
  }
};

// 园区下拉数据加载 20260924 新增
const loadParkOptions = async () => {
  try {
    const { list } = await getParkList();
    dataParkList.value = list;
  } catch (e) {
    logError(e);
  }
};

onMounted(async () => {
  // 先加载区域并赋初值，再执行首次查询，确保首页数据带区域过滤 20260925 修改,
  await loadRegionOptions();
  loadParkOptions();
  fetchData(true);
});
</script>
<style lang="less" scoped>
@import './index.less';
</style>
