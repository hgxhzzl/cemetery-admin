import { request } from '@/utils/request';

const Api = {
  queryManagementPeriod: '/managementPeriod/list',
  updateManagementPeriod: '/managementPeriod-save/update',
};

// 管理期限行数据：room 表 endDate 落在筛选时间段内的墓位 20260915 新增
// 命名规范：类型 PascalCase、函数 camelCase
export interface ManagementPeriodModel {
  idRoom: number;
  region: string;
  park: string;
  // 墓区编号
  xyNumber: string;
  // 管理费开始日期：修改弹窗「原开始日期」代入字段（列表仍按结束日期筛选展示）20261212 新增
  startDate: string;
  // 管理费结束日期：筛选依据与列表展示字段
  endDate: string;
  // 联系人：room.contacts 聚合列
  contacts: string;
  // 联系人电话：后端从 contacts 表聚合活动记录电话（空格分隔）
  contactsPhone: string;
}

export interface ListManagementPeriodResult {
  list: ManagementPeriodModel[];
  // 总记录数，供滚动加载判断是否还有下一页
  total: number;
}

// 管理期修改提交参数：原开始日期仅作存档，新开始日期写入 room.startDate 并联动收款链顺延，同时新增 period_change 记录 20260915 新增
export interface PeriodChangeParams {
  idRoom: number;
  // 原开始日期
  oldStartDate: string;
  // 新开始日期
  newStartDate: string;
  // 变更原因
  reason: string;
}

// 按区域/园区/结束日期时间段分页查询管理期限明细 20260915 新增
export function getManagementPeriodList(params: Record<string, unknown>) {
  return request.get<ListManagementPeriodResult>({
    url: Api.queryManagementPeriod,
    params,
  });
}

// 管理期修改：后端事务内新增 period_change 记录，并以新开始日期为链首顺延 adminfee 起止、回写 room.startDate/endDate 20260915 新增
export function updateManagementPeriod(data: PeriodChangeParams) {
  return request.post({
    url: Api.updateManagementPeriod,
    data,
  });
}
