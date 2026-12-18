import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// ============================================================
// 安葬证设置视图的交互（20261218 新增 20261218 修改）：
// 1. 安葬者A-D 右侧「选择」按钮 → 安葬者选择页（数据取该墓位活动下葬记录），选中回填对应安葬者姓名；
// 2. 逝者关系 → t-select 可选择可输入（参考数据取 taginfo tagType=deceasedRelation）。
// 测试环境固定 node（无 DOM，不渲染组件），故按源码文本锁定接线：漏传 :options、
// 漏注册视图 key 这类"编译不报错但功能不可用"的回归会被兜住（口径同 locale.spec.ts）
// ============================================================
const load = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');

const certView = load('../src/pages/gravePlotBusiness/components/CertificateFormView.vue');
const pageView = load('../src/pages/gravePlotBusiness/index.vue');
const selectView = load('../src/pages/gravePlotBusiness/components/ContactsSelectView.vue');
const deceasedSelectView = load('../src/pages/gravePlotBusiness/components/DeceasedSelectView.vue');
const zhLocale = load('../src/locales/lang/zh_CN.json');
const enLocale = load('../src/locales/lang/en_US.json');

// 模板属性换行由 prettier 决定，比对前把连续空白压成单个空格再截字段片段
const flat = (text: string) => text.replace(/\s+/g, ' ');
const fieldOf = (text: string, name: string) =>
  flat(text).match(new RegExp(`<t-form-item[^>]*name="${name}"[\\s\\S]*?</t-form-item>`))?.[0] ?? '';

describe('安葬证设置：安葬者A 选择', () => {
  it('安葬者A 输入框右侧有「选择」按钮并上抛 open-deceased-select（带目标字段）', () => {
    const field = fieldOf(certView, 'deceasedA');
    expect(field).toContain('v-model="formCertData.deceasedA"');
    expect(field).toMatch(/@click="\$emit\('open-deceased-select', 'deceasedA'\)"/);
    expect(field).toContain("$t('pages.gravePlotBusiness.select')");
  });

  it('子组件声明带字段参数的 open-deceased-select 事件，父页接回 handleOpenCertDeceasedSelect', () => {
    expect(certView).toContain("type CertDeceasedField = 'deceasedA' | 'deceasedB' | 'deceasedC' | 'deceasedD';");
    expect(certView).toContain("defineEmits<{ (e: 'open-deceased-select', field: CertDeceasedField): void }>();");
    expect(pageView).toContain('@open-deceased-select="handleOpenCertDeceasedSelect"');
    expect(pageView).toContain('certSelectTarget.value = field;');
  });

  it('选择页用独立视图 key 互斥切换，选中回填点击按钮对应的安葬者字段', () => {
    expect(pageView).toContain('certDeceasedSelect: isCertDeceasedSelectShow');
    expect(pageView).toContain("controlPageShow('certDeceasedSelect')");
    expect(pageView).toContain("formCertData.value[certSelectTarget.value] = row.deceased ?? '';");
    const certSelect = flat(pageView).match(/<deceased-select-view v-if="isCertDeceasedSelectShow"[\s\S]*?\/>/)?.[0];
    expect(certSelect).toContain(':form-data="formCertData"');
    expect(certSelect).toContain('@select="onSelectCertDeceased"');
    expect(certSelect).toContain('@back="handleCloseCertDeceasedSelect"');
  });

  it('选择页数据取该墓位活动下葬记录，无记录用新词条提示', () => {
    expect(pageView).toContain("getGravePlotBusinessByRoom(idRoom, 'buried')");
    expect(pageView).toContain("translate('pages.gravePlotBusiness.noBuriedRecord')");
    expect(zhLocale).toContain('"noBuriedRecord": "该墓位暂无下葬记录"');
    expect(enLocale).toContain('"noBuriedRecord": "No burial records for this grave"');
  });

  it('联系人选择页保留可选标题，词条仍可被其它入口复用', () => {
    expect(selectView).toContain('title?: string;');
    expect(selectView).toContain('{{ title ||');
    expect(zhLocale).toContain('"selectDeceasedTitle": "选择安葬者"');
    expect(enLocale).toContain('"selectDeceasedTitle": "Select Deceased"');
  });
});

describe('安葬证设置：安葬者选择页（DeceasedSelectView）', () => {
  it('选择页标题写死「选择安葬者」，表格行键为下葬记录主键', () => {
    expect(deceasedSelectView).toContain("$t('pages.gravePlotBusiness.selectDeceasedTitle')");
    expect(deceasedSelectView).toContain('row-key="idBuried"');
    expect(deceasedSelectView).toContain('records: GravePlotBusinessModel[];');
  });

  it('下葬日期列格式化展示，操作列逐行「选择」上抛行数据', () => {
    expect(deceasedSelectView).toContain('{{ formatDate(row.burialDate) }}');
    expect(deceasedSelectView).toContain("emit('select', row)");
    expect(deceasedSelectView).toContain("import { formatDate } from '@/utils/date';");
  });

  it('父页列定义为安葬者/安葬者身份证号/下葬日期/操作四列', () => {
    expect(pageView).toContain("title: translate('pages.gravePlotBusiness.deceased'), colKey: 'deceased'");
    expect(pageView).toContain(
      "title: translate('pages.gravePlotBusiness.deceasedIDCard'), colKey: 'deceasedIDCard', width: 200",
    );
    expect(pageView).toContain("title: translate('pages.gravePlotBusiness.burialDate'), colKey: 'burialDate'");
  });
});

describe('安葬证设置：安葬者B/C/D 选择', () => {
  it('安葬者B/C/D 输入框右侧同样有「选择」按钮，各自上抛对应目标字段', () => {
    const b = fieldOf(certView, 'deceasedB');
    expect(b).toContain('v-model="formCertData.deceasedB"');
    expect(b).toMatch(/@click="\$emit\('open-deceased-select', 'deceasedB'\)"/);
    const c = fieldOf(certView, 'deceasedC');
    expect(c).toMatch(/@click="\$emit\('open-deceased-select', 'deceasedC'\)"/);
    const d = fieldOf(certView, 'deceasedD');
    expect(d).toMatch(/@click="\$emit\('open-deceased-select', 'deceasedD'\)"/);
  });

  it('安葬者B/C/D 输入框复用与安葬者A同款定宽类，旧的自适应/全宽类不再出现', () => {
    expect(certView).toContain('.cert-deceased-pick {');
    expect(certView).not.toContain('cert-deceased-pick-input');
    expect(certView).not.toContain('cert-deceased-bcd-input');
    expect(fieldOf(certView, 'deceasedB')).toContain('class="contacts-inline-input"');
    expect(fieldOf(certView, 'deceasedC')).toContain('class="contacts-inline-input"');
    expect(fieldOf(certView, 'deceasedD')).toContain('class="contacts-inline-input"');
    expect(fieldOf(certView, 'deceasedB')).toContain('style="margin-left: auto"');
  });

  it('安葬者B/C 一行各半宽（span=6），安葬者D 单独成行', () => {
    expect(certView).toContain('<t-col :span="6">');
    expect(certView).toContain(`<t-col v-if="formCertData.equalDivision !== '1'" :span="6">`);
    expect(certView).toContain(
      `<t-row v-if="formCertData.equalDivision === '3'" :gutter="[32, 5]" style="margin-top: 5px">`,
    );
    expect(certView).not.toContain(':span="4"');
  });

  it('安葬者D 单独成行后不再按 label 高度下移，安葬者C 保留下移对齐B', () => {
    expect(fieldOf(certView, 'deceasedD')).not.toContain('cert-deceased-cd-item');
    expect(fieldOf(certView, 'deceasedC')).toContain('cert-deceased-cd-item');
  });
});

describe('安葬证设置：逝者关系下拉', () => {
  it('逝者关系为可选择可输入下拉，不再用输入框（口径同墓位下葬形态）', () => {
    const field = fieldOf(certView, 'deceasedRelation');
    expect(field).toContain('<t-select');
    expect(field).toContain('v-model="formCertData.deceasedRelation"');
    expect(field).toContain('filterable');
    expect(field).toContain('creatable');
    expect(field).toContain(':options="options"');
    expect(field).not.toContain('<t-input');
  });

  it('参考数据经 props 由父页的 taginfo 加载结果传入', () => {
    expect(certView).toContain('defineProps<{ options: { label: string; value: string }[] }>();');
    expect(pageView).toContain(':options="deceasedRelationOptions"');
    expect(pageView).toContain('loadDeceasedRelationOptions()');
  });
});
