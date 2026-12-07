import { request } from '@/utils/request';

const Api = {
  queryRoomQuery: '/roomQuery/list',
};

// 墓位信息查询行数据：墓位主体关联活动销售记录 20260924 新增
// 命名规范：类型 PascalCase、函数 camelCase 20260912 优化
export interface RoomQueryModel {
  idRoom: number;
  region: string;
  park: string;
  xyNumber: string;
  // 编号（room.serialNo）：20261207 新增，列插在预定人信息之前并参与关键词查找；未编号墓位为空串
  serialNo: string;
  buyer: string;
  // 预定信息：预定限期取 room 副本（未预定/已销售时为空），预定人与电话取活动预定记录（销售后记录软删即为空）20261129 新增
  reservationExpireDate: string | null;
  liaison: string | null;
  liaisonPhone: string | null;
  payerPhone: string | null;
  createDate: string | null;
  // 销售金额（sale.realPrice）：活动销售记录的实收金额，未销售墓位为 null 20261011 新增
  realPrice: number | null;
  deceased: string;
  // 联系人：列表按“姓名占 4 个汉字宽 + 11 位电话”展示，只取最新一条有效联系人的姓名/电话；
  // contactsCount > 1 时末尾加 "..." 提示还有第二个联系人（完整名单在详情的联系人卡片）20261204 修改
  contacts: string | null;
  contactsPhone: string | null;
  contactsCount: number;
  // 全部联系人整串（姓名+电话、「；」分隔）：供单元格悬停浮层展示，列表单元格只显示首个联系人 20261204 新增
  contactsAll: string | null;
  // 备注（room.remark）：列表新增备注列并参与关键词查找 20261003 新增
  remark: string;
  // 接口返回迁出状态供勾选过滤定位，列表不展示该列 20260924 修改
  transferOutStatus: string;
}

export interface ListRoomQueryResult {
  list: RoomQueryModel[];
  // 总记录数，供滚动加载判断是否还有下一页 20260924 新增
  total: number;
}

// 按区域/园区/销售日期范围分页查询墓位信息明细 20260924 新增
export function getRoomQueryList(params: Record<string, unknown>) {
  return request.get<ListRoomQueryResult>({
    url: Api.queryRoomQuery,
    params,
  });
}
