import { describe, expect, it } from 'vitest';

import type { RoomCardOverlayBData, RoomCardOverlayData } from '@/utils/burialCertificate';
import { buildRegionPrintText, buildRoomCardOverlayBHtml, buildRoomCardOverlayHtml } from '@/utils/burialCertificate';

// 安葬证为预印纸套打，字段按固定坐标落位；这里锁定的是"内容口径 + 坐标常量"，
// 实际是否压在预留栏上仍靠人工比对打印预览 20261217 新增
const baseData = {
  operate: '张经办',
  dateoperate: '2026  12 17',
  serialNo: 'A012',
  region: '南山',
  parkPosition: '佑福1排2号',
} satisfies RoomCardOverlayData;

describe('burialCertificate: 安葬证打印A 字段组装', () => {
  // 20261217 拆行：位置内容不再单行拼接，第一行只放区域，第二行放园区+位置编号
  it('位置拆两行输出，且都排在经办人之前', () => {
    const html = buildRoomCardOverlayHtml(baseData);
    expect(html).toContain('<span class="overlay-field overlay-field--position-region">南山</span>');
    expect(html).toContain('<span class="overlay-field overlay-field--position-park">佑福1排2号</span>');
    expect(html.indexOf('overlay-field--position-park')).toBeLessThan(html.indexOf('overlay-field--operate'));
    expect(html.indexOf('overlay-field--position-region')).toBeLessThan(html.indexOf('overlay-field--position-park'));
  });

  it('位置行同样走转义，拼装内容不能注入文档', () => {
    const html = buildRoomCardOverlayHtml({ ...baseData, region: '<b>甲</b>', parkPosition: '<i>乙</i>' });
    expect(html).toContain('&lt;b&gt;甲&lt;/b&gt;');
    expect(html).toContain('&lt;i&gt;乙&lt;/i&gt;');
    expect(html).not.toContain('<b>甲</b>');
    expect(html).not.toContain('<i>乙</i>');
  });

  // 20261217：PB 三字段整体左移 1cm（1cm≈37.8px）；位置行单独校准后拆两行（相隔行高 22px）；
  // 试打后按字段再微调：位置两行 left 330-18.9=311.1 / top 101-15.12=85.88与107.88，
  // 经办人 top 142-3.78=138.22，日期 top 272-7.56=264.44，编号 top 315-7.56=307.44
  it('试打校准后的坐标：位置两行 311.1/85.88与107.88，其余 138.22/264.44/307.44', () => {
    const html = buildRoomCardOverlayHtml(baseData);
    expect(html).toContain('.overlay-field--position-region { left: 311.1px; top: 85.88px; }');
    expect(html).toContain('.overlay-field--position-park { left: 311.1px; top: 107.88px; }');
    expect(html).toContain('.overlay-field--operate { left: 406px; top: 138.22px; }');
    expect(html).toContain('.overlay-field--dateoperate { left: 411px; top: 264.44px;');
    expect(html).toContain('.overlay-field--serialNo { left: 411px; top: 307.44px; }');
    expect(html).not.toContain('444px');
    expect(html).not.toContain('449px');
  });

  // 20261217 调整：全部字段整体下移 0.2cm（1cm≈37.8px → 7.56px），用零尺寸平移包裹层实现，
  // 字段自身坐标保持 PB 换算值不变（口径同打印B）
  it('整体下移 0.2cm 由包裹层承担，字段坐标不被改写', () => {
    const html = buildRoomCardOverlayHtml(baseData);
    expect(html).toContain('<div class="overlay-a-wrap">');
    expect(html).toContain('.overlay-a-wrap { position: absolute; left: 0; top: 7.56px; }');
  });

  it('屏幕媒体下隐藏字段（中间页不可见，仅打印预览展示）', () => {
    expect(buildRoomCardOverlayHtml(baseData)).toMatch(
      /@media screen\s*\{\s*\.overlay-field\s*\{\s*visibility: hidden;/,
    );
  });
});

// 20261217 新增：预印证书纸的区域栏习惯带“公墓/陵园”字样，库里只存短名，按短名补后缀
// （表内只包含已确认的两个区域名，新增园区时在此追加一行即可）
describe('burialCertificate: 打印A 第一行区域名补后缀', () => {
  it('九泉山补“公墓”、龙凤坡补“陵园”', () => {
    expect(buildRegionPrintText('九泉山')).toBe('九泉山公墓');
    expect(buildRegionPrintText('龙凤坡')).toBe('龙凤坡陵园');
  });

  it('表外区域名与已带后缀的名称原样输出，空白不参与拼接', () => {
    expect(buildRegionPrintText('南山')).toBe('南山');
    expect(buildRegionPrintText('九泉山公墓')).toBe('九泉山公墓');
    expect(buildRegionPrintText('  九泉山  ')).toBe('九泉山公墓');
    expect(buildRegionPrintText('')).toBe('');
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
    rowNumber: '二',
    seatNumber: '十二',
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

  // 20261217 调整：排号与序号拆为两个定宽居中盒（盒宽 39px），中心分别对齐安葬日期的
  // 月/日数字中心（dateazrq 左缘 122px，17px 宋体下数字与半角空格各 8.5px
  // → 月占 [173,190] 中心 181.5，日占 [215.5,233] 中心 224.25）
  it('排号居中到月份数字中心，序号居中到日子数字中心', () => {
    const html = buildRoomCardOverlayBHtml(baseBData);
    expect(html).toContain('<span class="overlay-b overlay-b--position-row">二</span>');
    expect(html).toContain('<span class="overlay-b overlay-b--position-seat">十二</span>');
    expect(html).toContain('.overlay-b--position-row { left: 162px; top: 236px; width: 39px;');
    expect(html).toContain('.overlay-b--position-seat { left: 204.75px; top: 236px; width: 39px;');
    expect(html).not.toContain('overlay-b--position-rowseat');
  });

  // 20261217：整页左移 0.3cm（≈11.34px）+ 上移 0.2cm（≈7.56px），同日再下移 0.15cm（≈5.67px）
  // → top 净 -1.89px（等效上移 0.05cm）；靠平移包裹层实现，故逐字段坐标不变；
  // 正常/合葬两种分支均套了包裹层
  it('整页偏移由平移包裹层承担，合葬打印同样生效', () => {
    const html = buildRoomCardOverlayBHtml(baseBData);
    expect(html).toContain('.overlay-b-wrap { position: absolute; left: -11.34px; top: -1.89px; }');
    expect(html).toContain('<body><div class="overlay-b-wrap">');
    const joint = buildRoomCardOverlayBHtml(baseBData, 'joint');
    expect(joint).toContain('<body><div class="overlay-b-wrap">');
    expect(joint).toContain('overlay-b--datehzrq');
  });
});
