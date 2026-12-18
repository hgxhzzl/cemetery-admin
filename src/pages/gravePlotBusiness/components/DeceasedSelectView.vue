<template>
  <!-- 安葬者选择视图（安葬证设置安葬者A-D「选择」按钮进入）：从联系人选择视图同款交互复制
       （20261218 新增）。模板结构与类名和 ContactsSelectView 一致，选择/返回逻辑留父页处理，
       本组件纯展示 + 事件上抛。数据为该墓位活动下葬记录（buried 表）：安葬者/安葬者身份证号/下葬日期。 -->
  <div>
    <t-form class="base-form" :data="formData" label-align="top" :label-width="100">
      <div class="form-basic-container">
        <div class="form-basic-item">
          <div class="form-basic-container-title">
            {{ $t('pages.gravePlotBusiness.selectDeceasedTitle') }}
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

            <!-- 该墓位活动下葬记录列表，操作列逐行「选择」按钮，点击回填安葬者姓名并返回 20261218 新增 -->
            <t-col :span="12">
              <t-form-item name="idBuried">
                <t-table
                  class="buried-record-table"
                  :data="records"
                  :columns="columns"
                  row-key="idBuried"
                  :bordered="true"
                  size="small"
                  :max-height="240"
                >
                  <!-- 下葬日期库中为 datetime，表格统一格式化为 yyyy-mm-dd（同下葬记录列表）20261218 新增 -->
                  <template #burialDate="{ row }">
                    {{ formatDate(row.burialDate) }}
                  </template>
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
  name: 'DeceasedSelectView',
};
</script>
<script setup lang="ts">
import { RollbackIcon } from 'tdesign-icons-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import type { GravePlotBusinessModel } from '@/api/gravePlotBusiness';
import { t } from '@/locales';
import { formatDate } from '@/utils/date';
import { formatPrice } from '@/utils/format';

import type { INITIAL_ROOM_DATA } from '../constants';

// 安葬者选择视图子组件：与联系人选择视图同款交互（整块独立视图），
// 墓位信息与下葬记录列表由父页传入，选中/返回经事件回抛父页处理 20261218 新增
type RoomFormData = typeof INITIAL_ROOM_DATA;

defineProps<{
  // 当前墓位信息（父页 formRoomData，只读展示）
  room: RoomFormData;
  // 该墓位活动下葬记录列表（父页 certDeceasedRecords）
  records: GravePlotBusinessModel[];
  // 下葬记录列表列定义（父页 deceasedSelectColumns）
  columns: PrimaryTableCol[];
  // 宿主 t-form 的数据模型（父页 formCertData，本视图无输入项、仅保持原表单上下文）
  formData?: Record<string, any>;
}>();

const emit = defineEmits<{
  (e: 'select', row: GravePlotBusinessModel): void;
  (e: 'back'): void;
}>();
</script>
<style lang="less" scoped>
// 安葬者选择视图样式：与 ContactsSelectView 同款（20261218 新增）。
// 只引表单结构 mixin 子库而非全量业务库：避开与本视图无关的裸类规则
// （.list-common-table/.detail-base 等）被复制成作用域内死规则；类名与原页面保持一致以复刻原视觉。
@import '../../../style/business/form-page-mixins.less';

// 表单容器：与业务登记表单同款紧凑骨架
.form-basic-container {
  .cms-form-basic-compact();
}

// 只读墓位信息行（两列布局）
.info-block {
  .cms-info-block();
}

// 只读信息行文字颜色：业务库 .des 裸类同规则，本视图独用时就近声明（不引全量库）20261218
.des {
  span {
    color: var(--td-text-color-secondary);
  }
}

// 下葬记录表：外框 + 竖格线（同联系人选择视图）20261218 新增
.buried-record-table {
  .cms-record-table-vertical();

  // 表头与数据行同高（定高 40px、纵向内边距归零、单元格行内链接不撑高行）：
  // 与墓位业务页下葬/联系人记录列表共用同一套行高规则 20261218 新增
  .cms-record-table-row();

  // 操作列与左侧数据列之间不画竖线（与墓位业务页联系人记录列表同款）：
  // 该线由前一列右边框（竖格线 mixin）与操作列左边框（TDesign bordered 逐格 border-left）叠成，两处都需去掉 20261218 新增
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
