<template>
  <div>
    <t-card class="cms-query-list-card-container" :bordered="false">
      <!-- 通道状态条：未就绪时把缺项列出来，并把发送按钮置灰——绝不假装可用 20261213 新增 -->
      <div class="fee-notice-status">
        <t-tag :theme="summary.channelReady ? 'success' : 'danger'" variant="light">
          {{ summary.channelReady ? t('pages.feeNotice.channelReady') : t('pages.feeNotice.channelNotReady') }}
        </t-tag>
        <t-tag v-if="summary.dryRun" theme="warning" variant="light">{{ t('pages.feeNotice.dryRunMode') }}</t-tag>
        <t-tag v-if="!summary.reportReady && !summary.dryRun" theme="warning" variant="light">
          {{ t('pages.feeNotice.reportNotReady') }}
        </t-tag>
        <!-- 只配了「到期前」模板时，逾期轮次单独提示并置灰对应筛选项 20261214 新增 -->
        <t-tag v-if="!summary.afterReady && !summary.dryRun" theme="warning" variant="light">
          {{ t('pages.feeNotice.afterTemplateMissing') }}
        </t-tag>
        <span v-if="missingText" class="fee-notice-status-missing">
          {{ t('pages.feeNotice.statusMissing') }}：{{ missingText }}
        </span>
        <span class="fee-notice-status-window">
          {{ t('pages.feeNotice.sendWindowTip', { start: summary.sendWindowStart, end: summary.sendWindowEnd }) }}
        </span>
      </div>

      <!-- 顶部统计：与名单共用同一份候选 SQL，右侧人数与列表总数同源 20261213 新增 -->
      <div class="fee-notice-summary">
        <div v-for="item in summaryItems" :key="item.key" class="fee-notice-summary-item">
          <span class="fee-notice-summary-value" :class="`fee-notice-summary-value-${item.theme}`">
            {{ item.value }}
          </span>
          <span class="fee-notice-summary-label">{{ item.label }}</span>
        </div>
      </div>

      <!-- 筛选条件：只按提醒窗口/关键词/是否已提醒筛选，区域由后端按操作员权限收窄 -->
      <t-form
        class="cms-query-filter-form"
        :data="formData"
        :label-width="QUERY_FORM_LABEL_WIDTH"
        colon
        @submit="handleQuery"
      >
        <div class="cms-query-filter-row">
          <t-form-item
            :label="t('pages.feeNotice.noticeWindow')"
            name="noticeWindow"
            class="cms-filter-item cms-filter-item-query cms-filter-item-basic"
          >
            <t-select
              v-model="formData.noticeWindow"
              class="cms-filter-control"
              :options="windowOptions"
              :placeholder="t('pages.feeNotice.noticeWindowPlaceholder')"
            />
          </t-form-item>

          <t-form-item
            :label="t('pages.feeNotice.keyword')"
            name="keyword"
            class="cms-filter-item cms-filter-item-query cms-filter-item-keyword"
          >
            <t-input
              v-model="formData.keyword"
              class="cms-filter-control"
              :placeholder="t('pages.feeNotice.keywordPlaceholder')"
              clearable
            />
          </t-form-item>

          <div class="fee-notice-only-unnotified">
            <t-checkbox v-model="formData.onlyUnnotified">{{ t('pages.feeNotice.onlyUnnotified') }}</t-checkbox>
          </div>

          <div class="cms-query-operation-container">
            <t-button theme="primary" type="submit">{{ t('operate.query') }}</t-button>
            <!-- 发送按 feeNotice.send 功能级权限门控；未配通道/未勾选一律置灰 -->
            <t-button
              v-if="canSend"
              theme="primary"
              variant="outline"
              :disabled="!summary.channelReady || selectedRows.length === 0"
              @click="openSendDialog"
            >
              {{ t('pages.feeNotice.send') }}
              <span v-if="selectedRows.length">（{{ selectedRows.length }}）</span>
            </t-button>
          </div>
        </div>
      </t-form>

      <t-table
        ref="tableRef"
        class="cms-query-table"
        :data="data"
        :columns="COLUMNS"
        row-key="idRoom"
        table-layout="fixed"
        max-height="calc(100vh - 490px)"
        :bordered="false"
        lazy-load
        stripe
        :selected-row-keys="selectedRowKeys"
        @select-change="onSelectChange"
        @scroll="onTableScroll"
      >
        <template #endDate="{ row }">{{ formatDate(row.endDate) }}</template>
        <template #noticeType="{ row }">
          {{
            row.noticeType === 'after30'
              ? t('pages.feeNotice.windowAfter30', { days: summary.afterDays })
              : t('pages.feeNotice.windowBefore30', { days: summary.beforeDays })
          }}
        </template>
        <template #phone="{ row }">
          <span :class="{ 'fee-notice-phone-invalid': !row.phoneValid }">
            {{ row.phone || t('pages.feeNotice.withoutPhone') }}
          </span>
        </template>
        <template #noticeState="{ row }">
          <t-tag :theme="stateTheme(row.noticeState)" variant="light">{{ stateText(row.noticeState) }}</t-tag>
        </template>
        <template #lastSubmitDate="{ row }">{{ row.lastSubmitDate || '-' }}</template>
        <template #lastNoticeOperator="{ row }">{{ row.lastNoticeOperator || '-' }}</template>
      </t-table>

      <!-- 底部信息行：左侧记录总数，右侧滚动加载状态 -->
      <div v-if="pagination.total > 0" class="cms-query-summary">
        <span>{{ translate('operate.total') }}{{ pagination.total }}{{ translate('operate.records') }}</span>
        <span v-if="loading" class="cms-query-summary-status">{{ t('pages.feeNotice.loading') }}</span>
        <span v-else-if="!hasMore" class="cms-query-summary-status">{{ t('pages.feeNotice.noMore') }}</span>
      </div>
    </t-card>

    <!-- 发送确认与结果回显：勾选人数、预估费用、逐条跳过原因都在弹窗里说清楚 -->
    <fee-notice-send-dialog
      v-model:visible="sendVisible"
      :count="selectedRows.length"
      :amount="estimatedAmount"
      :submitting="sending"
      :result="sendResult"
      :dry-run="summary.dryRun"
      @confirm="handleSendConfirm"
    />
  </div>
</template>
<script setup lang="ts">
import type { PrimaryTableCol, TableRowData } from 'tdesign-vue-next';
import { MessagePlugin } from 'tdesign-vue-next';
import { computed, onActivated, onMounted, ref } from 'vue';

import type {
  FeeNoticeListParams,
  FeeNoticeRowModel,
  FeeNoticeSendResult,
  FeeNoticeState,
  FeeNoticeSummaryModel,
  FeeNoticeWindow,
} from '@/api/feeNotice';
import { getFeeNoticeList, getFeeNoticeSummary, sendFeeNotice } from '@/api/feeNotice';
import { QUERY_FORM_LABEL_WIDTH } from '@/constants';
import { hasFunctionPower, useInfiniteScrollQuery, useTabCacheName, useTableScrollRestore } from '@/hooks';
import { t, translate } from '@/locales';
import { extractServerError } from '@/utils/apiError';
import { formatDate } from '@/utils/date';
import { logError } from '@/utils/logger';

import FeeNoticeSendDialog from './components/FeeNoticeSendDialog.vue';

defineOptions({
  name: 'FeeNotice',
});

// ============================================================
// 欠费短信提醒页（20261213 新增）：
// 按到期前/到期后窗口拉待提醒名单，勾选后批量发送；发送结果逐条回显跳过原因
// ============================================================

useTabCacheName('FeeNotice');

// 发送按“功能×动作”白名单判权（与后端 requireFunctionPower 同口径）；名单查询由菜单 feeNotice 门控
const canSend = computed(() => hasFunctionPower('feeNotice', 'feeNotice', 'send'));

// 缺项字段名 → 中文名：后端回英文列名，页面翻译成园方看得懂的词
const MISSING_LABELS: Record<string, string> = {
  enabled: 'missingEnabled',
  accessKeyId: 'missingAccessKeyId',
  accessKeySecret: 'missingAccessKeySecret',
  signName: 'missingSignName',
  templateBefore: 'missingTemplateBefore',
  templateAfter: 'missingTemplateAfter',
  contactPhone: 'missingContactPhone',
};

// ==================== 顶部统计与通道状态 ====================
const EMPTY_SUMMARY: FeeNoticeSummaryModel = {
  pendingCount: 0,
  sentCount: 0,
  deliveredCount: 0,
  undeliveredCount: 0,
  rejectedCount: 0,
  withoutPhone: 0,
  totalCount: 0,
  channelReady: false,
  // 两个轮次的就绪标志先置 true：首屏未拉到统计前不应把筛选项置灰，真实状态拉回后覆盖
  beforeReady: true,
  afterReady: true,
  reportReady: false,
  dryRun: false,
  // 窗口天数先按后端默认 30 占位，统计拉回后覆盖
  beforeDays: 30,
  afterDays: 30,
  missing: [],
  unitPrice: 0,
  dailyMax: 0,
  sendWindowStart: '09:00',
  sendWindowEnd: '20:00',
};

const summary = ref<FeeNoticeSummaryModel>({ ...EMPTY_SUMMARY });

const summaryItems = computed(() => [
  {
    key: 'pendingCount',
    label: t('pages.feeNotice.summaryPending'),
    value: summary.value.pendingCount,
    theme: 'pending',
  },
  { key: 'sentCount', label: t('pages.feeNotice.summarySent'), value: summary.value.sentCount, theme: 'sent' },
  {
    key: 'deliveredCount',
    label: t('pages.feeNotice.summaryDelivered'),
    value: summary.value.deliveredCount,
    theme: 'delivered',
  },
  {
    key: 'undeliveredCount',
    label: t('pages.feeNotice.summaryUndelivered'),
    value: summary.value.undeliveredCount,
    theme: 'undelivered',
  },
  {
    key: 'rejectedCount',
    label: t('pages.feeNotice.summaryRejected'),
    value: summary.value.rejectedCount,
    theme: 'rejected',
  },
  {
    key: 'withoutPhone',
    label: t('pages.feeNotice.summaryWithoutPhone'),
    value: summary.value.withoutPhone,
    theme: 'without',
  },
]);

const missingText = computed(() =>
  (summary.value.missing || [])
    .map((key) => (MISSING_LABELS[key] ? t(`pages.feeNotice.${MISSING_LABELS[key]}`) : key))
    .join('、'),
);

// ==================== 筛选条件 ====================
interface FormData {
  noticeWindow: FeeNoticeWindow;
  keyword: string;
  onlyUnnotified: boolean;
}

const formData = ref<FormData>({
  noticeWindow: 'before30',
  keyword: '',
  onlyUnnotified: false,
});

// 提醒范围：缺哪条模板就只置灰哪个轮次（「全部待办」含两个轮次，任一未就绪即置灰）20261214 调整
// 文案里的天数跟配置走（20261214 新增）：before30/after30 只是轮次代号，不再是“30 天”本身
const windowOptions = computed(() => [
  {
    value: 'before30',
    label: t('pages.feeNotice.windowBefore30', { days: summary.value.beforeDays }),
    disabled: !summary.value.beforeReady,
  },
  {
    value: 'after30',
    label: t('pages.feeNotice.windowAfter30', { days: summary.value.afterDays }),
    disabled: !summary.value.afterReady,
  },
  {
    value: 'all',
    label: t('pages.feeNotice.windowAll'),
    disabled: !summary.value.beforeReady || !summary.value.afterReady,
  },
]);

// ==================== 列表：列定义与无限滚动 ====================
const COLUMNS: PrimaryTableCol<TableRowData>[] = [
  {
    // 勾选列：服务端判定不可选的行（已提交/已送达/无手机号）复选框置灰 20261213 新增
    colKey: 'row-select',
    type: 'multiple',
    width: 64,
    fixed: 'left',
    disabled: ({ row }) => !row.canSelect,
  },
  { title: translate('pages.feeNotice.index'), width: 64, align: 'center', colKey: 'serial-number', fixed: 'left' },
  { title: translate('pages.feeNotice.region'), width: 110, colKey: 'region', ellipsis: true },
  { title: translate('pages.feeNotice.park'), width: 160, colKey: 'park', ellipsis: true },
  { title: translate('pages.feeNotice.xyNumber'), width: 120, colKey: 'xyNumber', ellipsis: true },
  { title: translate('pages.feeNotice.endDate'), width: 120, colKey: 'endDate' },
  { title: translate('pages.feeNotice.noticeType'), width: 120, colKey: 'noticeType' },
  { title: translate('pages.feeNotice.contacts'), width: 100, colKey: 'contacts', ellipsis: true },
  { title: translate('pages.feeNotice.phone'), width: 130, colKey: 'phone' },
  { title: translate('pages.feeNotice.noticeState'), width: 110, colKey: 'noticeState' },
  { title: translate('pages.feeNotice.lastSubmitDate'), width: 170, colKey: 'lastSubmitDate' },
  { title: translate('pages.feeNotice.lastNoticeOperator'), width: 110, colKey: 'lastNoticeOperator', ellipsis: true },
];

const tableRef = ref();

// 当前筛选条件查询参数：滚动分页与发送后刷新共用，避免两处条件拼装不一致
const getQueryParams = (current: number, pageSize: number): FeeNoticeListParams => ({
  noticeWindow: formData.value.noticeWindow,
  keyword: String(formData.value.keyword || '').trim(),
  // 开关未勾选时不下发该参数（保持既有请求形态）
  ...(formData.value.onlyUnnotified ? { onlyUnnotified: 1 as const } : {}),
  current,
  pageSize,
});

const { data, pagination, loading, hasMore, fetchData, onSubmit, handleScroll } =
  useInfiniteScrollQuery<FeeNoticeRowModel>(
    (current, pageSize) => getFeeNoticeList(getQueryParams(current, pageSize)),
    tableRef,
  );

// t-table 内容区滚动位置的记录/恢复（tab 切换往返）
const { onTableScroll, restoreTableScroll } = useTableScrollRestore(tableRef, handleScroll);

onActivated(() => {
  if (!data.value.length) {
    return;
  }
  restoreTableScroll();
});

// ==================== 勾选与发送 ====================
const selectedRowKeys = ref<Array<number | string>>([]);
const selectedRows = computed(() => data.value.filter((row) => selectedRowKeys.value.includes(row.idRoom)));

// 预估费用：单价来自配置页，只用于弹窗里给个量级，不参与计费
const estimatedAmount = computed(() => Number((summary.value.unitPrice * selectedRows.value.length).toFixed(4)));

const onSelectChange = (keys: Array<number | string>) => {
  selectedRowKeys.value = keys;
};

const sendVisible = ref(false);
const sending = ref(false);
const sendResult = ref<FeeNoticeSendResult | null>(null);

const openSendDialog = () => {
  if (selectedRows.value.length === 0) {
    return;
  }
  sendResult.value = null;
  sendVisible.value = true;
};

// 发送：服务端逐条重算（续缴/迁出/号码/频控），结果逐条回显，弹窗不自动关闭
const handleSendConfirm = async () => {
  if (sending.value) {
    return;
  }
  const idRooms = selectedRows.value.map((row) => row.idRoom);
  if (idRooms.length === 0) {
    return;
  }
  sending.value = true;
  try {
    const result = await sendFeeNotice(idRooms);
    sendResult.value = result;
    MessagePlugin.success(
      t('pages.feeNotice.sendResultMessage', {
        accepted: result.accepted + result.uncertain,
        rejected: result.rejected,
        skipped: result.skipped,
      }),
    );
    // 发送后名单状态已变化：清空勾选并刷新名单与统计
    selectedRowKeys.value = [];
    await Promise.all([fetchData(true), loadSummary()]);
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('pages.feeNotice.sendFailed'));
  } finally {
    sending.value = false;
  }
};

// ==================== 统计加载 ====================
const loadSummary = async () => {
  try {
    summary.value = await getFeeNoticeSummary(formData.value.noticeWindow);
  } catch (e) {
    logError(e);
    // 统计失败不阻断名单展示，但要让人看见：否则页面停在上一次的旧数字上
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

// ==================== 查询 ====================
// 查询/重置同一入口：清空勾选（旧勾选已不在本次结果里），刷新名单与统计
const handleQuery = () => {
  selectedRowKeys.value = [];
  onSubmit();
  loadSummary();
};

onMounted(() => {
  loadSummary();
  fetchData(true);
});

// ==================== 状态渲染 ====================
const stateText = (state: FeeNoticeState) => t(`pages.feeNotice.state.${state || 'none'}`);

// 状态配色：已送达绿、未送达/被拒红、在途/未知橙、无回执灰
const STATE_THEMES: Record<string, 'success' | 'danger' | 'warning' | 'default' | 'primary'> = {
  delivered: 'success',
  rejected: 'danger',
  undelivered: 'danger',
  sending: 'primary',
  interrupted: 'warning',
  uncertain: 'warning',
  unknown: 'warning',
  unavailable: 'default',
  none: 'default',
};

const stateTheme = (state: FeeNoticeState) => STATE_THEMES[state] || 'default';
</script>
<style lang="less" scoped>
@import './index.less';
</style>
