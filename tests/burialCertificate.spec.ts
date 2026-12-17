import { describe, expect, it } from 'vitest';

import type { RoomCardOverlayBData, RoomCardOverlayData } from '@/utils/burialCertificate';
import { buildRoomCardOverlayBHtml, buildRoomCardOverlayHtml } from '@/utils/burialCertificate';

// 安葬证为预印纸套打，字段按固定坐标落位；这里锁定的是"内容口径 + 坐标常量"，
// 实际是否压在预留栏上仍靠人工比对打印预览 20261217 新增
const baseData = {
  operate: '张经办',
  dateoperate: '2026  12 17',
  serialNo: 'A012',
  position: '南山佑福1排2号',
} satisfies RoomCardOverlayData;

describe('burialCertificate: 安葬证打印A 字段组装', () => {
  it('位置行随四字段输出，且排在经办人之前', () => {
    const html = buildRoomCardOverlayHtml(baseData);
    expect(html).toContain('<span class="overlay-field overlay-field--position">南山佑福1排2号</span>');
    expect(html.indexOf('overlay-field--position')).toBeLessThan(html.indexOf('overlay-field--operate'));
  });

  it('位置行同样走转义，拼装内容不能注入文档', () => {
    const html = buildRoomCardOverlayHtml({ ...baseData, position: '<b>甲</b>' });
    expect(html).toContain('&lt;b&gt;甲&lt;/b&gt;');
    expect(html).not.toContain('<b>甲</b>');
  });

  // 20261217：PB 三字段整体左移 1cm（1cm≈37.8px）；位置行单独校准：top 120→上移 0.5cm=101，left 406→左移 2cm=330
  it('坐标为左移后的 406/411，位置行 left=330 / top=101', () => {
    const html = buildRoomCardOverlayHtml(baseData);
    expect(html).toContain('.overlay-field--position { left: 330px; top: 101px; }');
    expect(html).toContain('.overlay-field--operate { left: 406px; top: 142px; }');
    expect(html).toContain('.overlay-field--dateoperate { left: 411px; top: 272px;');
    expect(html).toContain('.overlay-field--serialNo { left: 411px; top: 315px; }');
    expect(html).not.toContain('444px');
    expect(html).not.toContain('449px');
  });

  it('屏幕媒体下隐藏字段（中间页不可见，仅打印预览展示）', () => {
    expect(buildRoomCardOverlayHtml(baseData)).toMatch(
      /@media screen\s*\{\s*\.overlay-field\s*\{\s*visibility: hidden;/,
    );
  });
});

describe('burialCertificate: 安葬证打印B 坐标口径', () => {
  const baseBData = {
    cardman: '李持证人',
    relation: '父子',
    company: '某单位',
    address: '某市某路1号',
    usernamea: '王安葬者',
    dateazrq: '2026  12   01',
    park: '佑福',
    rowSeat: '一\u3000二\u3000',
    datehzrq: '2026  12   02',
    usernameb: '乙',
    usernamec: '丙',
    usernamed: '丁',
  } satisfies RoomCardOverlayBData;

  it('逐字段坐标仍为 PB 原值（A 版左移不作用于 B）', () => {
    const html = buildRoomCardOverlayBHtml(baseBData);
    expect(html).toContain('.overlay-b--cardman { left: 98px; top: 24px; }');
    expect(html).toContain('.overlay-b--dateazrq { left: 122px; top: 271px;');
    expect(html).toContain('李持证人');
  });

  // 20261217：整页左移 0.3cm（≈11.34px）+ 上移 0.2cm（≈7.56px）
  // 靠平移包裹层实现，故逐字段坐标不变；正常/合葬两种分支均套了包裹层
  it('整页偏移由平移包裹层承担，合葬打印同样生效', () => {
    const html = buildRoomCardOverlayBHtml(baseBData);
    expect(html).toContain('.overlay-b-wrap { position: absolute; left: -11.34px; top: -7.56px; }');
    expect(html).toContain('<body><div class="overlay-b-wrap">');
    const joint = buildRoomCardOverlayBHtml(baseBData, 'joint');
    expect(joint).toContain('<body><div class="overlay-b-wrap">');
    expect(joint).toContain('overlay-b--datehzrq');
  });
});
