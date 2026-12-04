<template>
  <!-- 收款人选择视图（销售形态收款人字段「选择」按钮进入）：交互与下葬形态联系人选择同款——
       独立整块视图展示可选列表，操作列逐行「选择」回填收款人并返回表单；本组件纯展示 + 事件上抛，
       列表取数/回填/返回逻辑留父页处理 20261204 新增。 -->
  <div>
    <t-form class="base-form" :data="formData" label-align="top" :label-width="100">
      <div class="form-basic-container">
        <div class="form-basic-item">
          <div class="form-basic-container-title">
            {{ $t('pages.gravePlotBusiness.selectPayeeTitle') }}
            <t-button class="cms-back-btn" style="float: right" theme="default" variant="text" @click="emit('back')">
              {{ $t('operate.backDetail') }}
              <rollback-icon size="16px" />
            </t-button>
          </div>

          <t-row class="info-block des" :gutter="[62, 5]">
            <t-col :span="6">
              <span>{{ $t('pages.room.park') }} : {{ room.park }}</span>
            </t-col>
            <t-col :span="6">
              <span>{{ $t('pages.room.xyNumber') }} : {{ room.xyNumber }}</span>
            </t-col>
            <t-col :span="6">
              <span>{{ $t('pages.room.roomType') }} : {{ t(room.roomType) }}</span>
            </t-col>
            <t-col :span="6">
              <span>{{ $t('pages.room.specs') }} : {{ room.specs }}</span>
            </t-col>
            <t-col :span="6">
              <span>{{ $t('pages.room.price') }} : {{ formatPrice(room.price) }}</span>
            </t-col>
            <t-col :span="6">
              <span>{{ $t('pages.room.saleStatus') }} : {{ t(room.saleStatus) }}</span>
            </t-col>
            <t-col :span="12">
              <span>{{ $t('pages.room.intoStatus') }} : {{ t(room.intoStatus) }}</span>
            </t-col>

            <!-- 本租户可选操作员列表（姓名/电话/职务，后端已排除停用账号），操作列逐行「选择」回填收款人 20261204 新增 -->
            <t-col :span="12">
              <t-form-item name="idOperator">
                <t-table
                  class="buried-record-table"
                  :data="records"
                  :columns="columns"
                  row-key="idOperator"
                  :bordered="true"
                  size="small"
                  :max-height="240"
                >
                  <template #op="{ row }">
                    <t-link theme="primary" @click="emit('select', row)">
                      {{ $t('pages.gravePlotBusiness.select') }}
                    </t-link>
                  </template>
                </t-table>
              </t-form-item>
            </t-col>
          </t-row>
        </div>
      </div>
    </t-form>
  </div>
</template>
<script lang="ts">
export default {
  name: 'OperatorSelectView',
};
</script>
<script setup lang="ts">
import { RollbackIcon } from 'tdesign-icons-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import type { OperatorSelectModel } from '@/api/model/operatorModel';
import { t, translate } from '@/locales';
import { formatPrice } from '@/utils/format';

import type { INITIAL_ROOM_DATA } from '../constants';

type RoomFormData = typeof INITIAL_ROOM_DATA;

defineProps<{
  // 当前墓位信息（父页 formRoomData，只读展示，用于确认本次开单对应的墓位）
  room: RoomFormData;
  // 可选操作员列表（父页 operatorRecords，来自 /operator-query/select）
  records: OperatorSelectModel[];
  // 宿主 t-form 的数据模型（父页 formBusinessData，本视图无输入项、仅保持原表单上下文）
  formData?: Record<string, any>;
}>();

const emit = defineEmits<{
  (e: 'select', row: OperatorSelectModel): void;
  (e: 'back'): void;
}>();

// 操作员列表列定义：姓名/电话/职务与操作人员页同名列一致，操作列逐行「选择」回填收款人；
// 操作列宽 110 + 居中，与墓位业务页各记录列表、选择联系人页的操作列同宽同对齐 20261204 统一
const columns: PrimaryTableCol[] = [
  { title: translate('pages.operator.name'), colKey: 'name' },
  { title: translate('pages.operator.phone'), colKey: 'phone', width: 160 },
  { title: translate('pages.operator.duties'), colKey: 'duties', width: 160 },
  { title: translate('operate.operation'), colKey: 'op', width: 110, align: 'center' },
];
</script>
<style lang="less" scoped>
// 收款人选择视图样式与联系人选择视图同款（原页面样式随模板迁入本组件 scoped 块）：
// 只引表单结构 mixin 子库而非全量业务库，类名与原页面保持一致以复刻原视觉 20261204 新增
@import '../../../style/business/form-page-mixins.less';

// 表单容器：与业务登记表单同款紧凑骨架
.form-basic-container {
  .cms-form-basic-compact();
}

// 只读墓位信息行（两列布局）
.info-block {
  .cms-info-block();
}

// 只读信息行文字颜色：业务库 .des 裸类同规则，本视图独用时就近声明（不引全量库）
.des {
  span {
    color: var(--td-text-color-secondary);
  }
}

// 选择记录表：外框 + 竖格线（与联系人选择表同款）
.buried-record-table {
  .cms-record-table-vertical();

  // 表头与数据行同高（定高 40px、纵向内边距归零、单元格行内链接不撑高行）：
  // 与墓位业务页下葬/联系人记录列表共用同一套行高规则 20261204 统一
  .cms-record-table-row();

  // 操作列与左侧数据列之间不画竖线（与墓位业务页记录列表同款）：
  // 该线由前一列右边框（竖格线 mixin）与操作列左边框（TDesign bordered 逐格 border-left）叠成，两处都需去掉 20261204 统一
  :deep(th:nth-last-child(2)),
  :deep(td:nth-last-child(2)) {
    border-right: none;
  }

  :deep(th:last-child),
  :deep(td:last-child) {
    border-left: none;
  }
}
</style>
