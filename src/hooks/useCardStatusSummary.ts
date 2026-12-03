import type { Ref } from 'vue';
import { computed } from 'vue';

import type { CardStatusRow } from '@/utils/cardStatus';
import { isBuried, isExpired, isSold, isUnsold } from '@/utils/cardStatus';

// 底部四态数量统计结果（未销售/已销售/已下葬/管理到期）
export interface CardStatusSummary {
  unsold: number;
  sold: number;
  buried: number;
  expired: number;
}

/**
 * 卡片页底部四态数量统计（墓位业务/墓位设置页共用）。
 * 统计**不使用**卡片着色的“取最高优先级”规则——那只是“一张卡只能一种颜色”的视觉归一：
 * 未销售/已销售看 room.saleStatus（已预定只置 reserveStatus，saleStatus 仍为未销售，照常计入），
 * 已下葬看 room.intoStatus（=buried，与下葬事务写入口径一致，不按安葬者姓名判定），管理到期看 endDate 早于今天；四项按各自事实独立计数，
 * 故一张墓位可同时计入多类（如已销售且已下葬），四项之和可能大于总数 20261203 抽取
 */
export const useCardStatusSummary = <T extends CardStatusRow>(list: Ref<T[]>) =>
  computed<CardStatusSummary>(() => {
    const summary: CardStatusSummary = { unsold: 0, sold: 0, buried: 0, expired: 0 };
    list.value.forEach((item) => {
      if (isUnsold(item.saleStatus)) summary.unsold += 1;
      if (isSold(item.saleStatus)) summary.sold += 1;
      if (isBuried(item.intoStatus)) summary.buried += 1;
      if (isExpired(item.endDate)) summary.expired += 1;
    });
    return summary;
  });
