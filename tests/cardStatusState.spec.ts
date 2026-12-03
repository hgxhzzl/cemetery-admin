import { describe, expect, it, vi } from 'vitest';

import { getCardStatusClass, isBuried, isExpired, isSold, isUnsold } from '@/utils/cardStatus';

// 切断 cardStatus → cardTheme → @/api/cardColor → request/store/router 的模块链（口径同 cardStatus.spec）
vi.mock('@/api/cardColor', () => ({ getCardColor: vi.fn() }));
// 关键：模拟「卡片颜色页把各态全部取消勾选」——卡片不应着色，但业务数量不能因此消失
vi.mock('@/utils/cardTheme', () => ({
  isCardStateEnabled: () => false,
  fetchAndApplyCardColors: vi.fn(),
  applyCardColors: vi.fn(),
}));

// 后端下发的状态值（见 api/model 与卡片着色口径）
const UNSOLD = 'statusType.saleStatusEnum.unsold';
const SOLD = 'statusType.saleStatusEnum.sold';
const BURIED = 'statusType.intoStatusEnum.buried';

describe('cardStatus: 数量统计的状态事实判定', () => {
  it('统计不受配色开关影响：配色全部取消勾选时卡片不着色，事实判定仍成立', () => {
    expect(getCardStatusClass('room', { saleStatus: SOLD }, { withUnsold: true })).toBe('');
    expect(isSold(SOLD)).toBe(true);
  });

  it('四项按各自事实独立判定，同一墓位可同时命中多类（不套用着色的互斥优先级）', () => {
    const row = { saleStatus: SOLD, intoStatus: BURIED, endDate: '2020-01-01' };
    expect(isSold(row.saleStatus)).toBe(true);
    expect(isBuried(row.intoStatus)).toBe(true);
    expect(isExpired(row.endDate)).toBe(true);
    // 着色仍按优先级取唯一一态（到期 > 已下葬 > 已销售）由 cardStatus.spec 覆盖，本文件已 mock 全部色态关闭,
    // 这里只验证统计口径不被优先级互斥压掉
    expect([isSold(row.saleStatus), isBuried(row.intoStatus), isExpired(row.endDate)]).toEqual([true, true, true]);
  });

  it('未销售按 room.saleStatus 判定，不受“已预定”影响：预定登记只写 reserveStatus，saleStatus 仍为未销售', () => {
    // 墓位业务页统计使用 item.saleStatus，已预定墓位的 saleStatus 仍为 unsold，因此照常计入“未销售”
    expect(isUnsold(UNSOLD)).toBe(true);
    expect(isUnsold(SOLD)).toBe(false);
    expect(isBuried('')).toBe(false);
    expect(isExpired('')).toBe(false);
  });

  it('管理到期按 endDate 早于今天判定，当天与空值都不算到期', () => {
    const today = new Date();
    const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
      today.getDate(),
    ).padStart(2, '0')}`;
    expect(isExpired(todayText)).toBe(false);
    expect(isExpired(null)).toBe(false);
    expect(isExpired('2020-01-01')).toBe(true);
  });
});
