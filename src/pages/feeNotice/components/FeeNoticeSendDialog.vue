<template>
  <t-dialog
    :visible="visible"
    :header="t('pages.feeNotice.sendDialogTitle')"
    :confirm-btn="confirmBtn"
    :cancel-btn="t('operate.cancel')"
    width="620px"
    @confirm="onConfirm"
    @cancel="onCancel"
    @close="onCancel"
  >
    <!-- 发送前确认：人数、预估费用、服务端二次校验口径、演练模式 20261213 新增 -->
    <div v-if="!result" class="fee-notice-send-body">
      <p class="fee-notice-send-count">{{ t('pages.feeNotice.sendDialogCount', { count }) }}</p>
      <p class="fee-notice-send-amount">
        {{ t('pages.feeNotice.sendDialogAmount', { amount: amount.toFixed(2) }) }}
      </p>
      <p class="fee-notice-send-tip">{{ t('pages.feeNotice.sendTipRecheck') }}</p>
      <p v-if="dryRun" class="fee-notice-send-tip fee-notice-send-tip-warn">
        {{ t('pages.feeNotice.sendTipDryRun') }}
      </p>
    </div>

    <!-- 发送后结果：汇总 + 逐条原因聚合成「原因（N 条）」，不给人看一屏 idRoom -->
    <div v-else class="fee-notice-send-result">
      <p class="fee-notice-send-summary">
        {{
          t('pages.feeNotice.sendResultSummary', {
            accepted: result.accepted + result.uncertain,
            rejected: result.rejected,
            skipped: result.skipped,
          })
        }}
      </p>
      <p v-if="result.uncertain > 0" class="fee-notice-send-tip fee-notice-send-tip-warn">
        {{ t('pages.feeNotice.sendResultUncertain', { count: result.uncertain }) }}
      </p>
      <div v-if="reasonItems.length > 0" class="fee-notice-send-reasons">
        <div class="fee-notice-send-reasons-title">{{ t('pages.feeNotice.sendResultReasons') }}</div>
        <ul>
          <li v-for="item in reasonItems" :key="item.reason">{{ item.reason }}（{{ item.count }}）</li>
        </ul>
      </div>
    </div>
  </t-dialog>
</template>
<script setup lang="ts">
import { computed } from 'vue';

import type { FeeNoticeSendResult } from '@/api/feeNotice';
import { t } from '@/locales';

// 发送确认弹窗（20261213 新增）：只负责展示与确认，发送请求由列表页发起
const props = defineProps<{
  visible: boolean;
  // 勾选条数
  count: number;
  // 预估费用（元）
  amount: number;
  submitting: boolean;
  // 发送结果：非空时切到结果视图，弹窗不自动关闭
  result: FeeNoticeSendResult | null;
  dryRun: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'confirm'): void;
}>();

// 未发送前给「确认发送」并上锁；出结果后只留「关闭」，避免在同一弹窗里连发两次
const confirmBtn = computed(() => {
  if (props.result) {
    return { content: t('operate.backDetail'), theme: 'default' as const };
  }
  return {
    content: t('pages.feeNotice.sendConfirm'),
    theme: 'primary' as const,
    loading: props.submitting,
    disabled: props.submitting || props.count === 0,
  };
});

// 未成功的原因聚合：跳过与被拒的每一条都带后端给的中文原因，这里只做计数
const reasonItems = computed(() => {
  const grouped = new Map<string, number>();
  (props.result?.results || []).forEach((item) => {
    if (item.status === 'accepted') {
      return;
    }
    const reason = item.reason || item.status;
    grouped.set(reason, (grouped.get(reason) || 0) + 1);
  });
  return [...grouped.entries()].map(([reason, count]) => ({ reason, count }));
});

const onConfirm = () => {
  // 结果视图下「确认」= 关闭
  if (props.result) {
    emit('update:visible', false);
    return;
  }
  if (props.submitting || props.count === 0) {
    return;
  }
  emit('confirm');
};

const onCancel = () => {
  emit('update:visible', false);
};
</script>
<style lang="less" scoped>
.fee-notice-send-body,
.fee-notice-send-result {
  line-height: 22px;
}

.fee-notice-send-count {
  font-size: 16px;
  font-weight: 500;
  color: var(--td-text-color-primary);
}

.fee-notice-send-amount,
.fee-notice-send-summary {
  margin-top: var(--td-comp-margin-s);
  color: var(--td-text-color-primary);
}

.fee-notice-send-tip {
  margin-top: var(--td-comp-margin-s);
  color: var(--td-text-color-placeholder);
  font-size: 13px;
}

.fee-notice-send-tip-warn {
  color: var(--td-warning-color);
}

.fee-notice-send-reasons {
  margin-top: var(--td-comp-margin-m);
  padding: var(--td-comp-paddingTB-s) var(--td-comp-paddingLR-l);
  background-color: var(--td-bg-color-secondarycontainer);
  border-radius: var(--td-radius-medium);
  max-height: 220px;
  overflow-y: auto;

  .fee-notice-send-reasons-title {
    font-weight: 500;
    color: var(--td-text-color-primary);
  }

  ul {
    margin: var(--td-comp-margin-xs) 0 0;
    padding-left: 20px;
    color: var(--td-text-color-secondary);
  }
}
</style>
