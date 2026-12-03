<template>
  <!-- 管理费收款登记表单的付款人/缴费字段块（payer/payePrhone/payerIDCard/payAmount/termYears/startDate/endDate/remark）：
       自原独立收管理费页 Adminfee FeeFormView 迁入墓位业务页「管理期」形态（20261203 入口迁移）。
       字段列均属登记表单，删除入口改为记录列表行内操作，故不再带原页 !isDeleteMode 判定；
       数据经 inject 共享页面 formAdminfeeData（v-model 写回同一份），付款人「选择」按钮与电话数字过滤经事件回本页
       （handleOpenAdminfeeContactsSelect / onPayePrhoneChange），提交/校验/票据仍留页面逻辑；
       字段宽度用内联 :style（322px），payer-inline-input 宽度覆盖留父页 :deep（穿透深层元素照常命中），本组件无全局覆盖。 -->
  <t-col :span="6">
    <t-form-item :required-mark="true" :label="$t('pages.adminfee.payer')" name="payer">
      <!-- 付款人输入框右侧“选择”按钮：点击打开该墓位联系人选择页，选中后回填付款人/电话/身份证号 20261004 新增 -->
      <div style="display: flex; gap: 8px; align-items: center">
        <t-input
          v-model="formFeeData.payer"
          class="payer-inline-input"
          :maxcharacter="20"
          show-limit-number
          :placeholder="$t('pages.adminfee.payerPlaceholder')"
        />
        <t-button theme="default" variant="outline" style="margin-left: auto" @click="$emit('open-contacts')">
          {{ $t('pages.adminfee.select') }}
        </t-button>
      </div>
    </t-form-item>
  </t-col>
  <!-- 付款人电话：库列名原始拼写 payePrhone，必填且 11 位数字 20261005 调整 -->
  <t-col :span="6">
    <t-form-item :required-mark="true" :label="$t('pages.adminfee.payePrhone')" name="payePrhone">
      <t-input
        v-model="formFeeData.payePrhone"
        :maxcharacter="11"
        show-limit-number
        :style="{ width: '322px' }"
        :placeholder="$t('pages.adminfee.payePrhonePlaceholder')"
        @change="(value) => $emit('paye-prone-change', value)"
      />
    </t-form-item>
  </t-col>
  <!-- 付款人身份证号：库列 payerIDCard，非必填，可由付款人“选择”回填 20261004 新增 -->
  <t-col :span="6">
    <t-form-item :label="$t('pages.adminfee.payerIDCard')" name="payerIDCard">
      <t-input
        v-model="formFeeData.payerIDCard"
        :maxcharacter="18"
        show-limit-number
        :style="{ width: '322px' }"
        :placeholder="$t('pages.adminfee.payerIDCardPlaceholder')"
      />
    </t-form-item>
  </t-col>
  <t-col :span="6">
    <t-form-item :required-mark="true" :label="$t('pages.adminfee.payAmount')" name="payAmount">
      <t-input-number
        v-model="formFeeData.payAmount"
        theme="normal"
        :min="0"
        :decimal-places="0"
        :style="{ width: '322px' }"
        :placeholder="$t('pages.adminfee.payAmountPlaceholder')"
      />
    </t-form-item>
  </t-col>
  <t-col :span="6">
    <t-form-item :required-mark="true" :label="$t('pages.adminfee.termYears')" name="termYears">
      <t-select
        v-model="formFeeData.termYears"
        :style="{ width: '322px' }"
        class="demo-select-base"
        clearable
        :placeholder="$t('pages.adminfee.termYearsPlaceholder')"
      >
        <t-option v-for="item in termYearsOptions" :key="item.value" :value="item.value" :label="item.label" />
      </t-select>
    </t-form-item>
  </t-col>
  <!-- 开始日期只读禁输入：默认取墓位信息的管理期结束日期（续费从上次到期日接续），修改时取记录原值；
       改用 disabled 而非 readonly：日期由系统派生，明确禁止聚焦/键入 20260909 新增 20261203 调整 -->
  <t-col :span="6">
    <t-form-item :label="$t('pages.adminfee.startDate')" name="startDate">
      <t-input
        v-model="formFeeData.startDate"
        class="fee-date-locked"
        disabled
        :style="{ width: '322px' }"
        :placeholder="$t('pages.adminfee.startDatePlaceholder')"
      />
    </t-form-item>
  </t-col>
  <!-- 结束日期只读禁输入：新建时初始与开始日期相等，选定缴费年限后 = 开始日期顺延年限年；同为 disabled 20260909 新增 20261203 调整 -->
  <t-col :span="6">
    <t-form-item :label="$t('pages.adminfee.endDate')" name="endDate">
      <t-input
        v-model="formFeeData.endDate"
        class="fee-date-locked"
        disabled
        :style="{ width: '322px' }"
        :placeholder="$t('pages.adminfee.endDatePlaceholder')"
      />
    </t-form-item>
  </t-col>
  <!-- 备注：半宽列，紧接结束日期同一行右侧 20261004 调整 -->
  <t-col :span="6">
    <t-form-item :label="$t('pages.adminfee.remark')" name="remark">
      <t-input
        v-model="formFeeData.remark"
        :maxcharacter="50"
        :height="124"
        :placeholder="$t('pages.adminfee.remarkPlaceholder')"
      />
    </t-form-item>
  </t-col>
</template>
<script lang="ts">
export default {
  name: 'AdminfeeFormView',
};
</script>
<script setup lang="ts">
import { inject } from 'vue';

import { adminfeeFormDataKey } from '../constants';

// 缴费年限下拉选项（父页 termYearsOptions，来自用户设置），仅展示无需回写
defineProps<{
  termYearsOptions: { value: number; label: string }[];
}>();

defineEmits<{
  (e: 'open-contacts'): void;
  (e: 'paye-prone-change', value: string | number): void;
}>();

// 管理费收款表单数据：由父页 provide 的 Ref（页面持有，提交/回填读同一份），模板自动解包后 v-model 编辑即写回 20261203 迁入
const formFeeData = inject(adminfeeFormDataKey)!;
</script>
<style lang="less" scoped>
// 日期只读框（开始/结束日期）：disabled 已禁止聚焦/键入，但 TDesign 禁用态文字偏浅，
// 这里保持主色文字 + 浅灰底，保证日期仍清晰可读 20261203 保留
.fee-date-locked {
  :deep(.t-input) {
    background-color: var(--td-bg-color-secondarycontainer);
  }

  :deep(.t-input__inner) {
    color: var(--td-text-color-primary);
  }
}
</style>
