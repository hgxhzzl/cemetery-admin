import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

// ============================================================
// 管理费形态「详情」视图态：详情页与修改页共用同一套字段（AdminfeeFormView），
// 唯一差异是视图态置为 detail —— 页面据此整表只读、隐藏确认提交。环境固定 node
// （无 DOM，不渲染组件），故只测 composable 的视图态切换与记录回填口径，
// tdesign 弹窗 / i18n / store / 接口全部替身 20261217 新增
// ============================================================
vi.mock('tdesign-vue-next', () => ({
  MessagePlugin: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}));
vi.mock('@/locales', () => ({ translate: (key: string) => key }));
vi.mock('@/store', () => ({
  useUserStore: () => ({ userName: '经办人', termYears: '3,5' }),
}));
vi.mock('@/api/adminfee', () => ({ getAdminfeeList: vi.fn(async () => ({ list: [] })) }));
vi.mock('@/api/gravePlotBusiness', () => ({
  deleteGravePlotBusiness: vi.fn(),
  insertGravePlotBusiness: vi.fn(),
  updateGravePlotBusiness: vi.fn(),
}));
vi.mock('@/api/receiptConfig', () => ({ getReceiptConfigForPrint: vi.fn(async () => ({ list: [] })) }));

import { useAdminfeeForm } from '@/pages/gravePlotBusiness/useAdminfeeForm';

// 一条已入库的收款记录：起止日期为库中 datetime，endDate 恰为 startDate 顺延 termYears（回填后重算不变值）
const RECORD = {
  idAdminfee: 7,
  idRoom: 3,
  payer: '李四',
  payePrhone: '13800000000',
  payerIDCard: '110101199001010011',
  payAmount: 300,
  startDate: '2020-01-01 00:00:00',
  endDate: '2023-01-01 00:00:00',
  termYears: 3,
  remark: '三期管理费',
  operator: '王五',
  createDate: '2020-01-02 09:30:00',
};

const setup = () => {
  const adminfeeEditMode = ref<'list' | 'add' | 'modify' | 'detail'>('list');
  const formRoomData = ref<any>({ idRoom: 3, region: 'A区', park: '福园', startDate: '', endDate: '' });
  const form = useAdminfeeForm({
    formRoomData,
    adminfeeEditMode,
    getRoomData: async () => undefined,
  });
  return { adminfeeEditMode, ...form };
};

describe('管理费形态视图态：详情 / 修改 / 新增', () => {
  let view: ReturnType<typeof setup>;

  beforeEach(() => {
    view = setup();
  });

  it('点详情：进入 detail 视图态（区别于 modify，页面据此置只读）', () => {
    view.onDetailAdminfeeRecord(RECORD as any);
    expect(view.adminfeeEditMode.value).toBe('detail');
  });

  it('点详情：与修改同样回填该条记录全量字段（起止日期归一为 yyyy-mm-dd）', () => {
    view.onDetailAdminfeeRecord(RECORD as any);
    expect(view.formAdminfeeData.value).toMatchObject({
      idAdminfee: 7,
      idRoom: 3,
      payer: '李四',
      payePrhone: '13800000000',
      payerIDCard: '110101199001010011',
      payAmount: 300,
      startDate: '2020-01-01',
      endDate: '2023-01-01',
      termYears: 3,
      remark: '三期管理费',
    });
  });

  it('点详情：清掉新建提交后的置灰标记（详情页打印按钮改由 idAdminfee 判定呈现）', () => {
    view.feeSubmitted.value = true;
    view.onDetailAdminfeeRecord(RECORD as any);
    expect(view.feeSubmitted.value).toBe(false);
  });

  it('详情后取消回列表视图（与修改页取消同口径）', () => {
    view.onDetailAdminfeeRecord(RECORD as any);
    view.onCancelAdminfee();
    expect(view.adminfeeEditMode.value).toBe('list');
  });

  it('点修改仍进入 modify 视图态（详情入口未改动原行为）', () => {
    view.onModifyAdminfeeRecord(RECORD as any);
    expect(view.adminfeeEditMode.value).toBe('modify');
  });

  it('点新增进入 add 视图态并清空上一条记录（详情/修改残留不带入）', () => {
    view.onDetailAdminfeeRecord(RECORD as any);
    view.handleClickAdminfeeAdd();
    expect(view.adminfeeEditMode.value).toBe('add');
    expect(view.formAdminfeeData.value.idAdminfee).toBe(0);
    expect(view.formAdminfeeData.value.payer).toBe('');
  });
});
