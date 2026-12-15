<template>
  <div v-if="isFormShow" class="sms-config-page">
    <!-- 一屏紧凑布局(20261214 调整):标签左置与控件同行 + 字段两列并排，卡片高度减半
         原先 label-align=top 时每个字段占“标签行 + 控件行”两行，13 个字段必然要滚动
         span 取 6 而不是 12：TDesign 栅格是 12 栏制，t-col-12 就是 100% 整行，两列必须用 6 -->
    <t-form
      class="base-form"
      :data="formData"
      label-align="left"
      label-width="176px"
      required-mark-position="right"
      @reset="onReset"
      @submit="onSubmit"
    >
      <!-- ==================== 通道凭证 ==================== -->
      <div class="form-basic-container">
        <div class="form-basic-item">
          <!-- 标题即页面名(20261214 调整):原先写“短信通道”,但它下面是通道/模板/发送控制三段合体,
               叫“短信通道”只盖住了第一段,与侧边菜单名也不一致 -->
          <div class="form-basic-container-title">{{ t('pages.smsConfig.pageTitle') }}</div>

          <!-- 通道状态条跟着标题走(20261214 调整):它描述的就是这段配置是否可用,
               原先顶在表单之外、与标题隔着一层白底卡,读起来像两条互不相干的提示 -->
          <div class="sms-status-bar">
            <t-tag :theme="conf.channelReady ? 'success' : 'danger'" variant="light">{{ statusText }}</t-tag>
            <t-tag v-if="conf.dryRun" theme="warning" variant="light">{{ t('pages.smsConfig.statusDryRun') }}</t-tag>
            <!-- 到期后模板单独报备：只配了到期前也能开通，仅逾期轮次暂不可用 20261214 新增 -->
            <t-tag v-if="!conf.afterReady && !conf.dryRun" theme="warning" variant="light">
              {{ t('pages.smsConfig.statusAfterTemplateMissing') }}
            </t-tag>
            <!-- 未就绪时把缺项直接列出来，不让园方对着一个开关猜“为什么发不出去” -->
            <span v-if="missingText" class="sms-status-missing">
              {{ t('pages.smsConfig.statusMissing') }}：{{ missingText }}
            </span>
          </div>

          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.enabled')" name="enabled">
                <t-switch v-model="formData.enabled" :disabled="!canSetting" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.signName')" name="signName">
                <t-input
                  v-model="formData.signName"
                  :placeholder="t('pages.smsConfig.signNamePlaceholder')"
                  :maxcharacter="40"
                  :readonly="!canSetting"
                />
              </t-form-item>
            </t-col>
          </t-row>

          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.accessKeyId')" name="accessKeyId">
                <t-input
                  v-model="formData.accessKeyId"
                  :placeholder="t('pages.smsConfig.accessKeyIdPlaceholder')"
                  :maxcharacter="80"
                  :readonly="!canSetting"
                />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.contactPhone')" name="contactPhone">
                <t-input
                  v-model="formData.contactPhone"
                  :placeholder="t('pages.smsConfig.contactPhonePlaceholder')"
                  :maxcharacter="20"
                  :readonly="!canSetting"
                />
              </t-form-item>
            </t-col>
          </t-row>

          <!-- AK Secret 永不回填：placeholder 只显示掩码，输入框始终为空，留空提交=不修改 -->
          <t-form-item
            :label="t('pages.smsConfig.accessKeySecret')"
            name="accessKeySecret"
            :help="conf.secretError ? t('pages.smsConfig.secretErrorPrompt') : ''"
          >
            <t-input
              v-model="formData.accessKeySecret"
              type="password"
              :placeholder="conf.secretMask || t('pages.smsConfig.secretPlaceholder')"
              :readonly="!canSetting"
              clearable
            />
          </t-form-item>
          <!-- 原两处分开的说明合并成一行：开关影响范围 + 密钥留空语义 -->
          <div class="sms-field-tip">
            {{ t('pages.smsConfig.enabledHint') }}；{{ t('pages.smsConfig.secretPlaceholder') }}
          </div>
        </div>
      </div>

      <!-- ==================== 短信模板与发送控制 ==================== -->
      <!-- 五段卡片合并成三段(20261214 调整):每张卡片固定吃掉「标题约 30px + 上下留白 16px」,
           卡片数从 5 降到 3 能直接省下约 100px,页面才装得进一屏 -->
      <div class="form-basic-container">
        <div class="form-basic-item">
          <!-- 卡片标题去掉(20261214 调整):整页只有三段,标题只为分段而存在;
               去掉后靠卡片间分割线区分,一屏内再省两行 -->
          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.templateBefore')" name="templateBefore">
                <t-input
                  v-model="formData.templateBefore"
                  :placeholder="t('pages.smsConfig.templatePlaceholder')"
                  :maxcharacter="40"
                  :readonly="!canSetting"
                />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <!-- 长说明不放在 form-item 的 help 上(20261214 调整):help 渲染在控件下方,
                   半宽列只剩约 290px,一段 50 字的文案要抄成 3 行,比整行小字高得多 -->
              <t-form-item :label="t('pages.smsConfig.templateAfter')" name="templateAfter">
                <t-input
                  v-model="formData.templateAfter"
                  :placeholder="t('pages.smsConfig.templatePlaceholder')"
                  :maxcharacter="40"
                  :readonly="!canSetting"
                />
              </t-form-item>
            </t-col>
          </t-row>

          <!-- 变量名与到期后模板可后补的说明行去掉(20261214 调整):这两句是给实施人员看的,
               园方只填已报备的模板 ID;真被服务商因变量不匹配拒绝时,测试发送会直接回中文原因 -->
          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.dailyMax')" name="dailyMax">
                <t-input-number
                  v-model="formData.dailyMax"
                  :min="1"
                  :max="2000"
                  :step="10"
                  :disabled="!canSetting"
                  :style="{ width: '100%' }"
                />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.unitPrice')" name="unitPrice">
                <t-input-number
                  v-model="formData.unitPrice"
                  :min="0"
                  :max="1"
                  :step="0.001"
                  :decimal-places="4"
                  :disabled="!canSetting"
                  :style="{ width: '100%' }"
                />
              </t-form-item>
            </t-col>
          </t-row>

          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.sendWindowStart')" name="sendWindowStart">
                <t-input
                  v-model="formData.sendWindowStart"
                  :placeholder="t('pages.smsConfig.sendWindowPlaceholder')"
                  :maxcharacter="5"
                  :readonly="!canSetting"
                />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.sendWindowEnd')" name="sendWindowEnd">
                <t-input
                  v-model="formData.sendWindowEnd"
                  :placeholder="t('pages.smsConfig.sendWindowPlaceholder')"
                  :maxcharacter="5"
                  :readonly="!canSetting"
                />
              </t-form-item>
            </t-col>
          </t-row>

          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.minIntervalHours')" name="minIntervalHours">
                <t-input-number
                  v-model="formData.minIntervalHours"
                  :min="0"
                  :max="168"
                  :step="1"
                  :disabled="!canSetting"
                  :style="{ width: '100%' }"
                />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.retryMax')" name="retryMax">
                <t-input-number
                  v-model="formData.retryMax"
                  :min="0"
                  :max="10"
                  :step="1"
                  :disabled="!canSetting"
                  :style="{ width: '100%' }"
                />
              </t-form-item>
            </t-col>
          </t-row>

          <!-- 欠费提醒的窗口天数(20261214 新增):原先两处 SQL 写死 30 天,改由园方自己定提前量与催缴时长 -->
          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.noticeBeforeDays')" name="noticeBeforeDays">
                <t-input-number
                  v-model="formData.noticeBeforeDays"
                  :min="1"
                  :max="180"
                  :step="1"
                  :disabled="!canSetting"
                  :style="{ width: '100%' }"
                />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.noticeAfterDays')" name="noticeAfterDays">
                <t-input-number
                  v-model="formData.noticeAfterDays"
                  :min="1"
                  :max="180"
                  :step="1"
                  :disabled="!canSetting"
                  :style="{ width: '100%' }"
                />
              </t-form-item>
            </t-col>
          </t-row>
          <div class="sms-field-tip">
            {{ t('pages.smsConfig.sendWindowHint') }}；{{ t('pages.smsConfig.minIntervalHoursHint') }}；{{
              t('pages.smsConfig.unitPriceHint')
            }}
          </div>
        </div>
      </div>

      <!-- ==================== 测试发送 ==================== -->
      <!-- 回执地址不再展示(20261214 调整):它由「访问域名 + 库名 + 系统生成的 Token」拼成,
           取值固定且日常无人改动,只在首次接入阿里云控制台时用一次;留在页面上等于常驻占位。
           需要时按 docs/管理费欠费短信提醒方案.md 里的拼接口径从服务端取 -->
      <div v-if="canSetting" class="form-basic-container">
        <div class="form-basic-item">
          <t-row :gutter="[24, 0]">
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.testPhone')" name="testPhone">
                <t-input
                  v-model="testPhone"
                  :placeholder="t('pages.smsConfig.testPhonePlaceholder')"
                  :maxcharacter="11"
                />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item :label="t('pages.smsConfig.testTemplate')" name="testTemplate">
                <t-radio-group v-model="testTemplate" variant="default-filled">
                  <t-radio-button value="before30">{{ t('pages.smsConfig.testBefore') }}</t-radio-button>
                  <t-radio-button value="after30">{{ t('pages.smsConfig.testAfter') }}</t-radio-button>
                </t-radio-group>
              </t-form-item>
            </t-col>
          </t-row>
          <div class="sms-test-row">
            <t-button theme="default" variant="outline" :loading="testing" @click="onTestSend">
              {{ t('pages.smsConfig.testSend') }}
            </t-button>
            <span class="sms-field-hint">{{ t('pages.smsConfig.testHint') }}</span>
          </div>
        </div>
      </div>

      <!-- 通道终点/回执超时/最近修改这行说明去掉(20261214 调整):三项均不可编辑,
           终点与超时由服务端 env 固定、修改人时间也只在查台账时有用,留在页面上只占高度 -->
      <div class="form-submit-container">
        <div class="form-submit-sub">
          <div class="form-submit-left">
            <t-button
              v-if="canSetting"
              theme="primary"
              class="form-submit-confirm"
              type="submit"
              :disabled="submitting"
            >
              {{ t('pages.smsConfig.submit') }}
            </t-button>
            <t-button v-if="canSetting" type="reset" class="form-submit-cancel" theme="default" variant="base">
              {{ t('operate.cancel') }}
            </t-button>
          </div>
        </div>
      </div>
    </t-form>
  </div>
</template>
<script setup lang="ts">
import { MessagePlugin } from 'tdesign-vue-next';
import { computed, onMounted, ref } from 'vue';

import type { SmsConfigModel, SmsConfigSaveParams } from '@/api/smsConfig';
import { getSmsConfig, saveSmsConfig, testSmsConfig } from '@/api/smsConfig';
import { hasFunctionPower, useSubmitGuard, useTabCacheName } from '@/hooks';
import { t, translate } from '@/locales';
import { extractServerError } from '@/utils/apiError';
import { logError } from '@/utils/logger';

defineOptions({
  name: 'SmsConfig',
});

// ============================================================
// 短信提醒设置页（20261213 新增）：
// 平台库 sms_config 单行配置，保存后「欠费短信提醒」页立即按新配置判断通道是否可用
// ============================================================

// 路由 name 为 smsConfig，组件名 SmsConfig，不登记则 keep-alive 缓存不到本页
useTabCacheName('SmsConfig');

// 保存/测试/重置 Token 统一按“功能×动作”白名单判权，与后端 requireFunctionPower 同口径
const canSetting = computed(() => hasFunctionPower('smsConfig', 'smsConfig', 'setting'));

// 缺项字段名 → 中文名：后端回的是英文列名（enabled/accessKeyId...），页面直接翻译成园方看得懂的词
const MISSING_LABELS: Record<string, string> = {
  enabled: 'missingEnabled',
  accessKeyId: 'missingAccessKeyId',
  accessKeySecret: 'missingAccessKeySecret',
  signName: 'missingSignName',
  templateBefore: 'missingTemplateBefore',
  templateAfter: 'missingTemplateAfter',
  contactPhone: 'missingContactPhone',
};

// 表单可编辑项：与 save 接口入参一一对应（reportToken 由后端生成，不在此列）
type SmsConfigFormData = SmsConfigSaveParams;

const INITIAL_DATA: SmsConfigFormData = {
  enabled: false,
  accessKeyId: '',
  accessKeySecret: '',
  signName: '',
  templateBefore: '',
  templateAfter: '',
  contactPhone: '',
  dailyMax: 500,
  unitPrice: 0.045,
  sendWindowStart: '09:00',
  sendWindowEnd: '20:00',
  minIntervalHours: 24,
  retryMax: 3,
  noticeBeforeDays: 30,
  noticeAfterDays: 30,
};

// 服务端最近一次返回的配置：状态条/回执地址/整机项都以它为准（表单里是用户正在改的值）
const conf = ref<SmsConfigModel>({
  enabled: 0,
  provider: 'aliyun',
  accessKeyId: '',
  secretMask: '',
  secretError: '',
  signName: '',
  templateBefore: '',
  templateAfter: '',
  contactPhone: '',
  dailyMax: 500,
  unitPrice: 0.045,
  sendWindowStart: '09:00',
  sendWindowEnd: '20:00',
  minIntervalHours: 24,
  retryMax: 3,
  noticeBeforeDays: 30,
  noticeAfterDays: 30,
  reportToken: '',
  reportUrl: '',
  channelReady: false,
  // 按轮次就绪（20261214 新增）：缺「到期后」模板不影响到期前开通
  beforeReady: false,
  afterReady: false,
  reportReady: false,
  dryRun: false,
  missing: [],
  operator: '',
  modifyDate: '',
  endpoint: '',
  reportTimeoutHours: 0,
});

const formData = ref<SmsConfigFormData>({ ...INITIAL_DATA });
// 重置基线：保存/重置都以“服务端最近一次配置”为基准，避免把未保存的改动当原值
const originData = ref<SmsConfigFormData>({ ...INITIAL_DATA });
const isFormShow = ref(false);
const testPhone = ref('');
const testTemplate = ref<'before30' | 'after30'>('before30');
const testing = ref(false);

const statusText = computed(() =>
  conf.value.channelReady ? t('pages.smsConfig.statusReady') : t('pages.smsConfig.statusNotReady'),
);

// 缺项文案：拿后端 missing 英文键换中文，未知键原样显示（便于排障，不做静默丢弃）
const missingText = computed(() =>
  (conf.value.missing || [])
    .map((key) => (MISSING_LABELS[key] ? t(`pages.smsConfig.${MISSING_LABELS[key]}`) : key))
    .join('、'),
);

// 服务端配置 → 表单值：AK Secret 永远留空（后端只回掩码），enabled 转 boolean
const applyConfig = (data: SmsConfigModel) => {
  conf.value = data;
  const next: SmsConfigFormData = {
    enabled: Number(data.enabled) === 1,
    accessKeyId: data.accessKeyId || '',
    accessKeySecret: '',
    signName: data.signName || '',
    templateBefore: data.templateBefore || '',
    templateAfter: data.templateAfter || '',
    contactPhone: data.contactPhone || '',
    dailyMax: Number(data.dailyMax) || 500,
    unitPrice: Number.isFinite(Number(data.unitPrice)) ? Number(data.unitPrice) : 0.045,
    sendWindowStart: data.sendWindowStart || '09:00',
    sendWindowEnd: data.sendWindowEnd || '20:00',
    minIntervalHours: Number(data.minIntervalHours) || 24,
    retryMax: Number.isFinite(Number(data.retryMax)) ? Number(data.retryMax) : 3,
    noticeBeforeDays: Number(data.noticeBeforeDays) || 30,
    noticeAfterDays: Number(data.noticeAfterDays) || 30,
  };
  originData.value = { ...next };
  formData.value = { ...next };
};

const fetchData = async () => {
  try {
    const data = await getSmsConfig();
    applyConfig(data);
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

onMounted(async () => {
  await fetchData();
  // 与收据配制页一致：数据到位后再显示表单，避免先渲染空表单再跳变
  setTimeout(() => {
    isFormShow.value = true;
  }, 280);
});

// 重置：回到服务端最近一次配置（含清空未保存的 Secret 输入）
const onReset = () => {
  formData.value = { ...originData.value };
};

// 数字兜底：input-number 被清空时值是 undefined，直接 Number() 会变成 NaN 提交，
// 后端只能回“预估单价需在 0–1 元之间”这类看不懂的错 20261213 新增
const toNumber = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// 保存：空 Secret 表示不修改；其余字段原样提交，校验口径由后端统一（缺项 400 带字段名）
const { submitting, run } = useSubmitGuard();
const onSubmit = () => {
  if (!canSetting.value) {
    return;
  }
  run(submitCore);
};

const submitCore = async () => {
  const payload: SmsConfigSaveParams = {
    enabled: formData.value.enabled,
    accessKeyId: String(formData.value.accessKeyId || '').trim(),
    accessKeySecret: String(formData.value.accessKeySecret || '').trim(),
    signName: String(formData.value.signName || '').trim(),
    templateBefore: String(formData.value.templateBefore || '').trim(),
    templateAfter: String(formData.value.templateAfter || '').trim(),
    contactPhone: String(formData.value.contactPhone || '').trim(),
    dailyMax: toNumber(formData.value.dailyMax, 500),
    unitPrice: toNumber(formData.value.unitPrice, 0.045),
    sendWindowStart: String(formData.value.sendWindowStart || '').trim(),
    sendWindowEnd: String(formData.value.sendWindowEnd || '').trim(),
    minIntervalHours: toNumber(formData.value.minIntervalHours, 24),
    retryMax: toNumber(formData.value.retryMax, 3),
    noticeBeforeDays: toNumber(formData.value.noticeBeforeDays, 30),
    noticeAfterDays: toNumber(formData.value.noticeAfterDays, 30),
  };
  try {
    await saveSmsConfig(payload);
    MessagePlugin.success(translate('pages.smsConfig.saveSuccess'));
    // 重新拉取而不是把表单值当结果：通道就绪状态、缺项、回执地址都由后端派生
    await fetchData();
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('pages.smsConfig.saveFailed'));
  }
};

// 测试发送：用表单当前值真发一条（不落库）；uncertain 不能当失败，短信可能已经发出
const onTestSend = async () => {
  if (testing.value) {
    return;
  }
  const phone = String(testPhone.value || '').trim();
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    return MessagePlugin.warning(translate('pages.smsConfig.testPhonePlaceholder'));
  }
  testing.value = true;
  try {
    const result = await testSmsConfig({
      phone,
      templateType: testTemplate.value,
      accessKeyId: String(formData.value.accessKeyId || '').trim(),
      accessKeySecret: String(formData.value.accessKeySecret || '').trim(),
      signName: String(formData.value.signName || '').trim(),
      templateBefore: String(formData.value.templateBefore || '').trim(),
      templateAfter: String(formData.value.templateAfter || '').trim(),
      contactPhone: String(formData.value.contactPhone || '').trim(),
    });
    if (result.status === 'ok') {
      MessagePlugin.success(
        result.dryRun ? translate('pages.smsConfig.testDryRun') : translate('pages.smsConfig.testSuccess'),
      );
    } else {
      MessagePlugin.warning(result.reason || translate('pages.smsConfig.testUncertain'));
    }
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('pages.smsConfig.testFailed'));
  } finally {
    testing.value = false;
  }
};
</script>
<style lang="less" scoped>
@import './index.less';
</style>
