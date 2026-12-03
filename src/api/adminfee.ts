import type { AdminfeeListResult } from '@/api/model/adminfeeModel';
import { request } from '@/utils/request';

const Api = {
  queryAdminfee: '/adminfee-query/',
};

// 按墓位查询管理费收款记录接口 20260909 新增
// 收管理费独立页已下线，记录取数由墓位业务页「管理期」入口的收款记录列表使用；
// 新增/修改/删除改走 /gravePlotBusiness-save|delete（type=adminfee），本文件不再提供写接口 20261203 调整
export function getAdminfeeList(idRoom: number) {
  return request.get<AdminfeeListResult>({
    url: Api.queryAdminfee,
    params: { idRoom },
  });
}
