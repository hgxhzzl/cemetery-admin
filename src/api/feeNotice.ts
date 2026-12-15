import { request } from '@/utils/request';

const Api = {
  queryList: '/feeNotice-list/list',
  querySummary: '/feeNotice-summary/summary',
  send: '/feeNotice-send/send',
};

// 提醒范围：到期前 N 天 / 逾期 N 天内 / 全部待办（后端把 all 展开为两个窗口的并集，N 取自短信配置的窗口天数）
export type FeeNoticeWindow = 'before30' | 'after30' | 'all';

// 行列状态：服务端按“最近一次台账”归一后下发，前端只负责上色与文案
// 注：sent（已提交）与 delivered（已送达）是两个不同结论，不能合成一个状态
export type FeeNoticeState =
  | 'none'
  | 'sending'
  | 'interrupted'
  | 'rejected'
  | 'accepted'
  | 'uncertain'
  | 'delivered'
  | 'undelivered'
  | 'unknown'
  | 'unavailable';

// 欠费短信待发名单行（20261213 新增）
export interface FeeNoticeRowModel {
  idRoom: number;
  region: string;
  park: string;
  xyNumber: string;
  endDate: string | null;
  noticeType: 'before30' | 'after30';
  contacts: string;
  // 已脱敏（138****1234）：真实号码只在服务端使用
  phone: string;
  phoneValid: boolean;
  noticeState: FeeNoticeState;
  lastNoticeType: string;
  lastSubmitStatus: string;
  lastReportStatus: string;
  lastReportCode: string;
  lastSubmitDate: string;
  lastNoticeOperator: string;
  // 服务端判定是否可勾选：已发送/已送达/无手机号一律置灰，前端只照做
  canSelect: boolean;
}

export interface FeeNoticeListResult {
  list: FeeNoticeRowModel[];
  total: number;
  onlyUnnotified: boolean;
}

// 顶部统计：与名单共用同一份候选 SQL，避免“统计 5 条、列表 4 条”
export interface FeeNoticeSummaryModel {
  pendingCount: number;
  sentCount: number;
  deliveredCount: number;
  undeliveredCount: number;
  rejectedCount: number;
  withoutPhone: number;
  totalCount: number;
  // 通道状态：channelReady=false 时前端发送按钮置灰并提示缺项，绝不假装可用
  channelReady: boolean;
  // 按轮次就绪（20261214 新增）：缺「到期后」模板时只置灰逾期轮次的筛选，不影响到期前
  beforeReady: boolean;
  afterReady: boolean;
  reportReady: boolean;
  dryRun: boolean;
  // 窗口天数（20261214 新增）：代码里的 before30/after30 只是轮次代号，
  // 筛选与列文案的“N 天”必须按这两个值渲染，否则园方改成 60 天页面还写 30
  beforeDays: number;
  afterDays: number;
  missing: string[];
  unitPrice: number;
  dailyMax: number;
  sendWindowStart: string;
  sendWindowEnd: string;
}

// 单条发送结果：skipped 表示服务端二次校验后跳过（已续缴/已迁出/无号码/频控）
export interface FeeNoticeSendItem {
  idRoom: number;
  status: 'accepted' | 'rejected' | 'uncertain' | 'skipped';
  reason: string;
}

export interface FeeNoticeSendResult {
  total: number;
  accepted: number;
  rejected: number;
  uncertain: number;
  skipped: number;
  results: FeeNoticeSendItem[];
}

export interface FeeNoticeListParams {
  noticeWindow: FeeNoticeWindow;
  keyword: string;
  // 只看未提醒：勾选时后端追加 lastNotice is null
  onlyUnnotified?: 1;
  current: number;
  pageSize: number;
}

// 待发名单分页查询（区域由后端按操作员权限收窄，前端不传）20261213 新增
export function getFeeNoticeList(params: FeeNoticeListParams) {
  return request.get<FeeNoticeListResult>({
    url: Api.queryList,
    params,
  });
}

// 顶部统计 + 通道状态 20261213 新增
export function getFeeNoticeSummary(noticeWindow: FeeNoticeWindow) {
  return request.get<FeeNoticeSummaryModel>({
    url: Api.querySummary,
    params: { noticeWindow },
  });
}

// 批量发送：服务端逐条重算（续缴/迁出/号码/频控），跳过原因随结果返回 20261213 新增
export function sendFeeNotice(idRooms: number[]) {
  return request.post<FeeNoticeSendResult>({
    url: Api.send,
    data: { idRooms },
  });
}
