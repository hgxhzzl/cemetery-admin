<template>
  <div>
    <!-- 列表开始：参照墓区销售页改为筛选行+卡片网格布局，去掉左侧园区树 20260828 修改 -->
    <div v-show="isListShow" class="table-tree-container">
      <div class="list-tree-content room-page-content">
        <div
          class="list-common-table room-list-panel"
          :class="{ 'room-list-panel--full': hasQueried && roomCardRows.length }"
        >
          <t-form
            class="cms-card-filter-bar"
            :data="formfindData"
            :label-width="BUSINESS_BASIC_FORM_LABEL_WIDTH"
            colon
            @reset="resetFilter"
            @submit="onSubmit"
          >
            <t-row>
              <t-col :span="10">
                <!-- 筛选条件横向排列，条件之间空隙固定 24px，不随屏幕宽度变化 20260914 修改 -->
                <div class="cms-card-filter-inline">
                  <!-- 区域由墓区设置下区域三级菜单经路由下发：下拉框仅展示当前区域且不可用（不可切换，同墓位业务页）20260925 新增；
                       本页筛选行 4 项，区域/排号下拉框收窄至 120px（页面专属类），避免排序项窜行 -->
                  <t-form-item
                    :label="$t('pages.room.region')"
                    name="region"
                    class="cms-filter-item room-filter-item-narrow"
                  >
                    <t-select
                      v-model="formfindData.region"
                      class="demo-select-base cms-filter-control room-filter-control-narrow"
                      disabled
                      :placeholder="$t('pages.room.regionPlaceholder')"
                    >
                      <t-option :value="menuRegion" :label="menuRegion">{{ menuRegion }}</t-option>
                    </t-select>
                  </t-form-item>
                  <t-form-item :label="$t('pages.room.park')" name="park" class="cms-filter-item cms-filter-item-basic">
                    <t-select
                      v-model="formfindData.park"
                      class="demo-select-base cms-filter-control"
                      :placeholder="$t('pages.room.parkPlaceholder')"
                      @change="onSelectChange"
                    >
                      <t-option
                        v-for="(item, index) in availableParkList"
                        :key="index"
                        :value="item.value"
                        :label="item.label"
                      >
                        {{ item.label }}
                      </t-option>
                    </t-select>
                  </t-form-item>
                  <t-form-item
                    :label="$t('pages.room.yNum')"
                    name="yNum"
                    class="cms-filter-item room-filter-item-narrow"
                  >
                    <t-select
                      v-model="formfindData.yNum"
                      class="demo-select-base cms-filter-control room-filter-control-narrow"
                      :placeholder="$t('pages.room.yNumSelectPlaceholder')"
                      clearable
                      @change="onSelectChange"
                    >
                      <t-option v-for="(item, index) in yNumList" :key="index" :value="item.value" :label="item.label">
                        {{ item.label }}
                      </t-option>
                    </t-select>
                  </t-form-item>
                  <!-- 排序选项：对排号升/降序展示卡片行组，默认降序；分段控件样式同墓位业务页 20260925 新增 -->
                  <t-form-item
                    :label="$t('pages.gravePlotBusiness.sortOrder')"
                    name="sortOrder"
                    class="cms-filter-item room-filter-item-sort"
                  >
                    <t-radio-group v-model="formfindData.sortOrder" variant="default-filled" size="small">
                      <t-radio-button value="asc">{{ $t('pages.gravePlotBusiness.sortAsc') }}</t-radio-button>
                      <t-radio-button value="desc">{{ $t('pages.gravePlotBusiness.sortDesc') }}</t-radio-button>
                    </t-radio-group>
                  </t-form-item>
                </div>
              </t-col>

              <t-col :span="2" class="operation-container">
                <t-button theme="primary" type="submit">
                  {{ $t('operate.query') }}
                </t-button>
                <!-- 新增按钮保留，仍按墓室模块新增权限控制显示 20260828 修改 -->
                <t-button v-if="canRoom('create')" @click="handleClickCreate">
                  {{ $t('operate.create') }}
                </t-button>
              </t-col>
            </t-row>
          </t-form>

          <!-- 查询后无数据时不展示卡片区，仅在筛选表单下方居中提示 20260828 修改 -->
          <div v-if="hasQueried && !roomCardRows.length" class="room-no-data">{{ t('common.noData') }}</div>

          <!-- 卡片区 + 底部工具行统一交给通用 RoomCardList 组件（S1b 并入，与 buried/reserve/transferOut/contacts 同构）：
               信息行由 cardMetaFields 配置承接（墓型(i18n)/规格/价格(price)/购墓人/管理期(date)）；每卡状态外框经 cardClass 下发
               （前缀 roomcard）；无状态胶囊行；工具行右侧颜色图例经 toolbar-legend 插槽注入（缩放控件由组件统一持有），
               滚动位置经 @scroll/restoreScroll 保持 20261020 P2 S1b -->
          <room-card-list
            v-if="hasQueried && roomCardRows.length"
            ref="roomRoomCardRef"
            :rows="roomCardRows"
            :zoom="roomZoom"
            :total-text="listTotalText"
            :total-count="visibleRoomList.length"
            :meta-fields="cardMetaFields"
            :actions="cardActions"
            :card-class="cardStatusClass"
            @zoom-in="handleZoomIn"
            @zoom-out="handleZoomOut"
            @action="onCardAction"
            @scroll="roomCardScrollTop = $event"
          >
            <!-- 工具行左侧（记录数右侧）：四态数量统计，口径与墓位业务页一致（四项按各自事实独立计数），
                 颜色图例仍走 toolbar-legend 20261203 新增 -->
            <template #toolbar-summary>
              <div class="room-list-toolbar__summary">
                <span class="room-summary-item">
                  {{ $t('statusType.saleStatusEnum.unsold') }}
                  <strong class="room-summary-item__value">{{ roomStatusSummary.unsold }}</strong>
                </span>
                <span class="room-summary-item">
                  {{ $t('statusType.saleStatusEnum.sold') }}
                  <strong class="room-summary-item__value">{{ roomStatusSummary.sold }}</strong>
                </span>
                <span class="room-summary-item">
                  {{ $t('statusType.intoStatusEnum.buried') }}
                  <strong class="room-summary-item__value">{{ roomStatusSummary.buried }}</strong>
                </span>
                <span class="room-summary-item">
                  {{ $t('pages.gravePlotBusiness.legendExpired') }}
                  <strong class="room-summary-item__value">{{ roomStatusSummary.expired }}</strong>
                </span>
              </div>
            </template>
            <!-- 工具行右侧：仅需注入外框颜色图例（未销售橙/已预定黄/已销售绿/已下葬蓝/管理到期浅红，同墓位业务页）；
                 放大/缩小卡片控件已交 RoomCardList 组件统一持有 20261020 P2 S1b -->
            <template #toolbar-legend>
              <div class="room-list-toolbar__legend">
                <span v-if="isCardStateEnabled('unsold')" class="room-legend-item">
                  <i class="room-legend-item__swatch room-legend-item__swatch--unsold" />
                  {{ $t('statusType.saleStatusEnum.unsold') }}
                </span>
                <span v-if="isCardStateEnabled('reserved')" class="room-legend-item">
                  <i class="room-legend-item__swatch room-legend-item__swatch--reserved" />
                  {{ $t('statusType.reserveStatusEnum.reserved') }}
                </span>
                <span v-if="isCardStateEnabled('sold')" class="room-legend-item">
                  <i class="room-legend-item__swatch room-legend-item__swatch--sold" />
                  {{ $t('statusType.saleStatusEnum.sold') }}
                </span>
                <span v-if="isCardStateEnabled('buried')" class="room-legend-item">
                  <i class="room-legend-item__swatch room-legend-item__swatch--buried" />
                  {{ $t('statusType.intoStatusEnum.buried') }}
                </span>
                <span v-if="isCardStateEnabled('expired')" class="room-legend-item">
                  <i class="room-legend-item__swatch room-legend-item__swatch--expired" />
                  {{ $t('pages.gravePlotBusiness.legendExpired') }}
                </span>
              </div>
            </template>
          </room-card-list>

          <t-dialog
            v-model:visible="confirmVisible"
            :header="dialogHeader"
            :body="confirmBody"
            :on-cancel="onCancel"
            @confirm="onConfirmDelete"
          />
        </div>
      </div>
    </div>
    <!-- 列表结束 -->
    <!-- 详情开始：与墓区销售/下葬/预定/联系/管理费收款/销售查询页共用 room-detail 组件 20260912 统一 -->
    <room-detail
      v-if="isDetailShow"
      :room="detailRoom"
      :reserve="detailReserve"
      :sale="detailSale"
      :buried="detailBuried"
      :adminfees="detailAdminfees"
      :contacts="detailContacts"
      :transfer-out="detailTransferOut"
      @close="ClickDetailClose"
    />
    <!-- 详情结束 -->
    <!-- 新建始 -->
    <div v-if="isCreateShow">
      <t-form
        ref="formCreate"
        class="base-form"
        :data="formData"
        label-align="top"
        :label-width="100"
        required-mark-position="right"
        @reset="onReset"
      >
        <div class="form-basic-container">
          <div class="form-basic-item">
            <div v-show="isCreate" class="form-basic-container-title">
              {{ $t('pages.room.creatTitle') }}
              <t-button
                class="cms-back-btn"
                style="float: right"
                theme="default"
                variant="text"
                @click="ClickCreateClose()"
              >
                {{ $t('operate.backDetail') }}
                <rollback-icon size="16px" />
              </t-button>
            </div>
            <div v-show="isModify" class="form-basic-container-title">
              {{ $t('pages.room.modifyTitle') }}
              <t-radio-group v-model="formDataModify" style="padding-left: 120px">
                <t-radio value="1" @click="ClickSingleData"> {{ $t('pages.room.singleData') }} </t-radio>
                <t-radio value="2" @click="ClickMultipleData"> {{ $t('pages.room.multipleData') }} </t-radio>
              </t-radio-group>
              <t-button
                class="cms-back-btn"
                style="float: right"
                theme="default"
                variant="text"
                @click="ClickCreateClose()"
              >
                {{ $t('operate.backDetail') }}
                <rollback-icon size="16px" />
              </t-button>
            </div>
            <!-- 表单内容 -->

            <t-row class="row-gap" :gutter="[32, 5]">
              <!-- 区域信息不展示,新建时仍预填 menuRegion 供提交与园区联动 20260902 修改 -->
              <t-col :span="6">
                <t-form-item :required-mark="true" :label="$t('pages.room.park')" name="park">
                  <t-select
                    v-model="formData.park"
                    :style="{ width: '322px' }"
                    class="demo-select-base"
                    :placeholder="$t('pages.room.parkRequiredPlaceholder')"
                    clearable
                    :disabled="isModify"
                  >
                    <t-option
                      v-for="(item, index) in createAvailableParkList"
                      :key="index"
                      :value="item.value"
                      :label="item.label"
                    >
                      {{ item.label }}
                    </t-option>
                  </t-select>
                </t-form-item>
              </t-col>
              <!-- :format="format" -->
              <t-col :span="6">
                <t-form-item :required-mark="true" :label="$t('pages.room.yNum')" name="yNum">
                  <t-input-number
                    v-model="formData.yNum"
                    large-number
                    max="100"
                    min="1"
                    theme="normal"
                    :style="{ width: '147px' }"
                    :placeholder="$t('pages.room.yNumPlaceholder')"
                    @blur="changeNumberFocus('yNum', formData.yNum)"
                  />

                  <p v-show="isMultiple">&nbsp;&nbsp;{{ $t('pages.room.to') }}&nbsp;&nbsp;</p>
                  <t-input-number
                    v-show="isMultiple"
                    v-model="formData.yNumTo"
                    large-number
                    max="100"
                    min="1"
                    theme="normal"
                    :style="{ width: '147px' }"
                    :placeholder="$t('pages.room.yNumPlaceholder')"
                    @blur="changeNumberFocus('yNumTo', formData.yNumTo)"
                  />
                </t-form-item>
              </t-col>

              <t-col :span="6">
                <t-form-item :required-mark="true" :label="$t('pages.room.xNum')" name="xNum">
                  <t-input-number
                    v-model="formData.xNum"
                    large-number
                    max="100"
                    min="1"
                    theme="normal"
                    :style="{ width: '147px' }"
                    :placeholder="$t('pages.room.xNumPlaceholder')"
                    @blur="changeNumberFocus('xNum', formData.xNum)"
                  />

                  <p v-show="isMultiple">&nbsp;&nbsp;{{ $t('pages.room.to') }}&nbsp;&nbsp;</p>
                  <t-input-number
                    v-show="isMultiple"
                    v-model="formData.xNumTo"
                    large-number
                    max="100"
                    min="1"
                    theme="normal"
                    :style="{ width: '147px' }"
                    :placeholder="$t('pages.room.xNumPlaceholder')"
                    @blur="changeNumberFocus('xNumTo', formData.xNumTo)"
                  />
                </t-form-item>
              </t-col>
              <!-- 空占位：单条修改时补满序号行，使编号换行与墓位类型同行（TDesign为12栅格，span6=半行） 20260916 修改 -->
              <t-col v-if="isModify && formDataModify === '1'" :span="6"></t-col>
              <!-- 单条修改时新增编号行（独占一行），值为xyNumber可编辑保存 20260831 新增 -->
              <t-col v-if="isModify && formDataModify === '1'" :span="6">
                <t-form-item :label="$t('pages.room.xyNumber')" name="xyNumber">
                  <t-input
                    v-model="formData.xyNumber"
                    :maxcharacter="20"
                    show-limit-number
                    :style="{ width: '322px' }"
                    :placeholder="$t('pages.room.xyNumberPlaceholder')"
                  />
                </t-form-item>
              </t-col>
              <!-- 墓位类型上移至编号右侧同行（各占半行） 20260916 修改 -->
              <t-col :span="6">
                <t-form-item :required-mark="true" :label="$t('pages.room.roomType')" name="roomType">
                  <t-select
                    v-model="formData.roomType"
                    :style="{ width: '322px' }"
                    class="demo-select-base"
                    :placeholder="$t('pages.room.roomTypePlaceholder')"
                    clearable
                  >
                    <t-option
                      v-for="(item, index) in TYPE_ROOM_TYPES"
                      :key="index"
                      :value="item.value"
                      :label="t(item.label)"
                    >
                      {{ t(item.label) }}
                    </t-option>
                  </t-select>
                </t-form-item>
              </t-col>
              <t-col :span="6">
                <t-form-item :required-mark="true" :label="$t('pages.room.specs')" name="specs">
                  <t-input
                    v-model="formData.specs"
                    :maxcharacter="20"
                    show-limit-number
                    :style="{ width: '322px' }"
                    :placeholder="$t('pages.room.specsPlaceholder')"
                  />
                </t-form-item>
              </t-col>

              <t-col :span="6">
                <t-form-item :required-mark="true" :label="$t('pages.room.price')" name="price">
                  <!-- priceString 列已删，价格直接绑数值 price 录入，千分位仅用于展示位 20260910 修改 -->
                  <t-input-number
                    v-model="formData.price"
                    large-number
                    max="9999999"
                    min="1"
                    theme="normal"
                    :style="{ width: '322px' }"
                    :placeholder="$t('pages.room.pricePlaceholder')"
                  />
                </t-form-item>
              </t-col>
            </t-row>
          </div>
        </div>

        <div class="form-submit-container">
          <div class="form-submit-sub">
            <div class="form-submit-left">
              <t-button theme="primary" class="form-submit-confirm" :disabled="submitting" @click="ClickSubmit()">
                {{ $t('operate.confirm') }}
              </t-button>
              <t-button v-if="isCreate" class="form-submit-cancel" theme="default" type="reset">
                {{ $t('operate.cancel') }}
              </t-button>
              <t-button v-if="isModify" class="form-submit-cancel" theme="default" @click="ClickReset()">
                {{ $t('operate.cancel') }}
              </t-button>
            </div>
          </div>
        </div>
      </t-form>
    </div>
    <!-- 新建结束 -->
  </div>
</template>
<script lang="ts">
export default {
  name: 'Room',
};
</script>
<script setup lang="ts">
import { RollbackIcon } from 'tdesign-icons-vue-next';
import { DialogPlugin, MessagePlugin } from 'tdesign-vue-next';
import { computed, nextTick, onActivated, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import type { RoomModel } from '@/api/model/roomModel';
import { deleteRoom, getIdList, getRoomList, insertRoom, updateRoom } from '@/api/room';
import RoomCardList from '@/components/room-card-list/index.vue';
import type { RoomCardAction, RoomCardMetaField } from '@/components/room-card-list/types';
import RoomDetail from '@/components/room-detail/index.vue';
import { BUSINESS_BASIC_FORM_LABEL_WIDTH, TYPE_ROOM_TYPES } from '@/constants';
import type { CardRowArg } from '@/hooks';
import {
  delayControlPageShow,
  hasFunctionPower,
  useCardGrid,
  useCardStatusSummary,
  useParkRoomFilter,
  useRoomDetail,
  useSubmitGuard,
  useTabCacheName,
} from '@/hooks';
import { t, translate } from '@/locales';
import { extractServerError } from '@/utils/apiError';
import { getCardStatusClass } from '@/utils/cardStatus';
import { isCardStateEnabled } from '@/utils/cardTheme';
import { logError } from '@/utils/logger';

import { FIND_DATA, INITIAL_DATA } from './constants';

type FilterFormData = typeof FIND_DATA;
type RoomFormData = typeof INITIAL_DATA;

// ==================== 通用：权限与视图切换 ====================
// 向tab记录登记组件真实name，修复后端路由name与组件name不一致导致切tab不保活、查询数据丢失的问题 20260828 修复,
useTabCacheName('Room');

// 墓位设置新建按钮改按“功能×动作”白名单判权(与后端 requireFunctionPower 同口径),单功能菜单功能键=菜单名 'room'(仅 create);
// 修改/删除按墓位业务态而非权限列门控(room 仅新建受权限控制) 20261023 动作列迁移,
const canRoom = (action: string) => hasFunctionPower('room', 'room', action);

// 区域由墓区设置下的区域三级菜单经路由meta下发，挂载时读取一次；
// keep-alive按fullPath区分实例，各区域tab互不影响，无需响应式监听 20260831 新增,
const menuRegion = (useRoute().meta.region as string) || '';

const dialogHeader = translate('operate.deleteDataCPrompt');

// 卡片销售/下葬状态胶囊行已换为购墓人/管理期两行，不再需要状态配色函数 statusKey 20261012 移除

// 迁出状态枚举 key：已迁出。设置页列表不展示已迁出的墓位，已迁出的墓位也不可修改 20260921 新增
const TRANSFER_OUT_OUT = 'statusType.transferOutStatusEnum.out';

// 视图互斥显示：列表 / 详情 / 新建修改 20260828 梳理,
const isListShow = ref(false);
const isDetailShow = ref(false);
const isCreateShow = ref(false);
const isCreate = ref(false);
const isModify = ref(false);
const isMultiple = ref(false);
const formDataModify = ref('0');

const controlPageShow = (name: string) => {
  if (name === 'list') {
    isCreateShow.value = false;
    isDetailShow.value = false;
    isCreate.value = false;
    isModify.value = false;
    isListShow.value = true;
  }
  if (name === 'detail') {
    isCreateShow.value = false;
    isListShow.value = false;
    isDetailShow.value = true;
  }
  if (name === 'createCreate') {
    isDetailShow.value = false;
    isListShow.value = false;
    isCreateShow.value = true;
    isModify.value = false;
    isCreate.value = true;
    formDataModify.value = '2';
    isMultiple.value = true;
  }
  if (name === 'createModify') {
    setTimeout(() => {
      isListShow.value = false;
      isDetailShow.value = false;
      isCreate.value = false;
      formDataModify.value = '1';
      isModify.value = true;
      isMultiple.value = false;
      isCreateShow.value = true;
    }, 180);
  }
  if (name === 'single') {
    formDataModify.value = '1';
    isMultiple.value = false;
  }
  if (name === 'multiple') {
    formDataModify.value = '2';

    isMultiple.value = true;
  }
};

// ==================== 列表：状态与筛选下拉数据 ====================
// 区域初始值取自菜单下发的区域，页面不再提供区域切换 20260831 修改,
const formfindData = ref<FilterFormData>({ ...FIND_DATA, region: menuRegion });

// 区域/园区下拉、园区联动、排号去重、查询二次过滤收敛于公共 useParkRoomFilter 20260914 抽取
const {
  dataRoomList,
  searchRoomList,
  hasQueried,
  dataParkList,
  availableParkList,
  yNumList,
  getSelectedRegionLabel,
  getRegionData,
  getParkData,
  onSelectChange,
  getRoomData,
  onSubmit,
  getDefaultFilterPark,
} = useParkRoomFilter<RoomModel>(formfindData, (park, region) => getRoomList(park, region));

// ==================== 列表：卡片行分组与缩放 ====================
// 设置页不展示已迁出的墓位（迁出为终态，其展示由迁出查询页负责），
// 原始查询数据保留在 searchRoomList 供多条修改范围校验使用 20260921 新增
const visibleRoomList = computed(() =>
  searchRoomList.value.filter((item) => item.transferOutStatus !== TRANSFER_OUT_OUT),
);
// 卡片网格：按排分组补位/缩放控制/记录数文案统一由 useCardGrid 提供 20260914 抽取
const {
  zoom: roomZoom,
  handleZoomIn,
  handleZoomOut,
  cardRows: rawRoomCardRows,
  totalText: listTotalText,
} = useCardGrid(visibleRoomList);

// 排序选项：对排号 yNum 升/降序，默认降序；useCardGrid 内行组固定按排号升序分组，
// 降序时反转行组（组内序号顺序不变），升序保持原序，同墓位业务页 20260925 新增
const roomCardRows = computed(() =>
  formfindData.value.sortOrder === 'asc' ? rawRoomCardRows.value : rawRoomCardRows.value.slice().reverse(),
);

// 底部记录数右侧的四态数量统计（未销售/已销售/已下葬/管理到期）：数据源与记录数同源（已过滤迁出），
// 口径与墓位业务页完全一致（四项按各自事实独立计数，不套用卡片着色的互斥优先级）20261203 新增,
const roomStatusSummary = useCardStatusSummary(visibleRoomList);

// 卡片区已迁入通用 RoomCardList，滚动容器在子组件内部，经组件 expose 的 restoreScroll 恢复（tab 往返保持滚动行）20261020 P2 S1b
const roomRoomCardRef = ref<{ restoreScroll: (top: number) => void } | null>(null);
const roomCardScrollTop = ref(0);

onActivated(() => {
  // 列表视图且有卡片数据时才恢复；详情/登记视图无卡片区不处理
  if (!isListShow.value || !roomCardRows.value.length) {
    return;
  }
  nextTick(() => {
    roomRoomCardRef.value?.restoreScroll(roomCardScrollTop.value);
  });
});

const resetFilter = () => {
  formfindData.value = {
    ...FIND_DATA,
    region: menuRegion, // 区域由菜单下发，重置时不清空 20260831 修改,
    park: getDefaultFilterPark(),
  };
  searchRoomList.value = dataRoomList.value;
};

onMounted(() => {
  getRegionData();
  getParkData();
  // 列表不再默认查询展示，需用户选择园区后手动查询 20260831 修改,
  // 初始视图延时口径收敛至公共 delayControlPageShow（本页 controlPageShow 仍为本地实现，保留额外状态重置）20261019 收敛
  delayControlPageShow(controlPageShow, 'list');
});

// ==================== 列表：删除确认 ====================
const confirmVisible = ref(false);
// 待删除的墓位记录，卡片操作直接传行数据，替代原表格行下标方式 20260828 修改,
const deleteRoomRow = ref<RoomModel | null>(null);

const confirmBody = computed(() => {
  if (deleteRoomRow.value) {
    const { region, park, yNum, xNum } = deleteRoomRow.value;
    return `${translate('operate.deleteDataAPrompt')}${region}${park}${yNum}${translate(
      'operate.row',
    )}${xNum}${translate('operate.deleteDataBPrompt')}`;
  }
  return '';
});

const resetIdx = () => {
  deleteRoomRow.value = null;
};

const onCancel = () => {
  resetIdx();
};

// 仅"未预定/未销售/未下葬/未迁出"的墓位允许删除，任一状态流转后即禁止 20260902 新增 20260916 加迁出条件,
const isRoomDeletable = (row: CardRowArg<RoomModel>) => {
  const currentRow = row.row ?? row;
  return (
    currentRow.reserveStatus === 'statusType.reserveStatusEnum.unreserved' &&
    currentRow.saleStatus === 'statusType.saleStatusEnum.unsold' &&
    currentRow.intoStatus === 'statusType.intoStatusEnum.incomplet' &&
    // 旧数据迁出状态为 NULL，仅"已迁出"禁删
    currentRow.transferOutStatus !== 'statusType.transferOutStatusEnum.out'
  );
};

const handleClickDelete = (row: CardRowArg<RoomModel>) => {
  const currentRow = row.row ?? row;
  deleteRoomRow.value = currentRow;
  confirmVisible.value = true;
};

const onConfirmDelete = async () => {
  if (!deleteRoomRow.value) {
    return;
  }
  const { idRoom } = deleteRoomRow.value;
  // 原写法 catch 里只记日志,后续仍无条件弹“删除成功”,失败时谎报结果;
  // 改为按删除是否真正成功分流提示,并透出后端语义文案(审查修复 20261021 P1-5),
  let deleted = false;
  try {
    await deleteRoom(idRoom);
    deleted = true;
    const i = dataRoomList.value.findIndex((item) => item.idRoom === idRoom);
    if (i > -1) {
      dataRoomList.value.splice(i, 1);
    }
    onSelectChange();
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('operate.deleteFailedPrompt'));
  }
  resetIdx();
  confirmVisible.value = false;
  if (deleted) {
    MessagePlugin.success(translate('operate.deleteSuccessPrompt'));
  }
};

// ==================== 列表：详情与修改入口 ====================
let roomDetailRequestId = 0;

// 详情数据：单条墓位与活动预定/销售记录、下葬/收款/联系人记录列表，统一由 useRoomDetail 管理 20260912 统一 20260914 抽取
const {
  detailRoom,
  detailReserve,
  detailSale,
  detailBuried,
  detailAdminfees,
  detailContacts,
  detailTransferOut,
  loadDetail,
  clearDetail,
} = useRoomDetail();

// 点击卡片详情：拉取 6 类详情数据后进入详情视图 20260828 修改 20260914 抽取
const handleClickDetail = async (row: CardRowArg<RoomModel>) => {
  try {
    const currentRow = row.row ?? row;
    await loadDetail(currentRow.idRoom);
    controlPageShow('detail');
  } catch (e) {
    logError(e);
  }
};

// 点击卡片修改：校验墓位可查后进入修改表单 20260828 修改,
// 已迁出的墓位不可修改（迁出为终态）；旧数据 NULL 视为未迁出 20260921 新增
const isRoomModifiable = (row: CardRowArg<RoomModel>) => {
  const currentRow = row.row ?? row;
  return currentRow.transferOutStatus !== TRANSFER_OUT_OUT;
};

const handleClickModify = async (row: CardRowArg<RoomModel>) => {
  const currentRow = row.row ?? row;
  if (!isRoomModifiable(currentRow)) {
    return MessagePlugin.warning(translate('pages.room.transferOutNotModifiablePrompt'));
  }
  const loaded = await getRoomID(currentRow.idRoom);
  if (!loaded) {
    return;
  }

  controlPageShow('createModify');
};

const handleClickCreate = async () => {
  onCreateMounted();
  controlPageShow('createCreate');
};

// ==================== RoomCardList 卡片配置（S1b 迁入通用组件，与 transferOut/buried 同构）====================
// 信息行：墓型(i18n，值同首行右侧胶囊文案)/规格/价格(千分位)/购墓人/管理期(date)，无状态胶囊行（口径同原内联卡片）
const cardMetaFields: RoomCardMetaField[] = [
  { labelKey: 'pages.room.roomType', field: 'roomType', format: 'i18n' },
  { labelKey: 'pages.room.specs', field: 'specs', format: 'text' },
  { labelKey: 'pages.room.price', field: 'price', format: 'price' },
  { labelKey: 'pages.room.buyer', field: 'buyer', format: 'text' },
  { labelKey: 'pages.adminfee.period', field: 'endDate', format: 'date' },
];
// 每卡状态外框：前缀改中性 roomcard 以匹配 RoomCardList scoped 内实体化的外框类（色值仍走全局 card-color 变量，视觉不变）
const cardStatusClass = (row: RoomModel) => getCardStatusClass('roomcard', row, { withUnsold: true });
// 操作 详情/删除/修改：删除按“未预定/未销售/未下葬/未迁出”门控，修改按“未迁出”门控（口径同原内联卡片）
const cardActions: RoomCardAction[] = [
  { name: 'detail', labelKey: 'operate.detail', theme: 'primary' },
  { name: 'delete', labelKey: 'operate.delete', theme: 'danger', visible: (row) => isRoomDeletable(row) },
  { name: 'modify', labelKey: 'operate.modify', theme: 'danger', visible: (row) => isRoomModifiable(row) },
];
// RoomCardList 上抛的操作名回本页分发到既有处理函数（处理逻辑一字未改）20261020 P2 S1b
const onCardAction = (name: string, row: RoomModel) => {
  switch (name) {
    case 'detail':
      handleClickDetail(row);
      break;
    case 'delete':
      handleClickDelete(row);
      break;
    case 'modify':
      handleClickModify(row);
      break;
    default:
      break;
  }
};

const getRoomID = async (id: number) => {
  const currentRequestId = ++roomDetailRequestId;

  try {
    const { list } = await getIdList(id);
    if (currentRequestId !== roomDetailRequestId) {
      return false;
    }

    if (!list || list.length === 0) {
      return false;
    }

    const dataQuery = list[0];
    dataQuery.xNum = dataQuery.xNum.toString();
    dataQuery.yNum = dataQuery.yNum.toString();
    dataQuery.xNumTo = dataQuery.xNum.toString();
    dataQuery.yNumTo = dataQuery.yNum.toString();
    formData.value = dataQuery;
    return true;
  } catch (e) {
    logError(e);
    return false;
  }
};

// 区域下拉已从新建表单移除,联动函数随之清理 20260902 修改,

// 新建表单重置回调 20260828 梳理,
const onReset = () => {
  // 取消新建，无需额外处理 20260828 梳理,
};

const ClickReset = () => {
  getRoomID(formData.value.idRoom);
};

// ==================== 详情 ====================
// 详情关闭：清空详情数据并回到列表，与其它共用页返回逻辑一致 20260912 统一
const ClickDetailClose = () => {
  clearDetail();
  controlPageShow('list');
};

// 新建/修改表单数据 20260828 梳理,
const formData = ref<RoomFormData>({ ...INITIAL_DATA });

// 新建表单园区下拉随所选区域联动过滤，复用列表已加载的园区数据 20260828 修改,
const createAvailableParkList = computed(() => {
  const { region } = formData.value;
  if (!region) {
    return dataParkList.value;
  }
  return dataParkList.value.filter((item) => item.region === region || item.region === getSelectedRegionLabel(region));
});

const changeNumberFocus = (value: string, number: string) => {
  if (number === undefined || number === null || number === '') {
    return;
  }

  const normalizedValue = String(number).replace(/\D/g, '');

  if (normalizedValue === '') {
    return;
  }

  if (value === 'yNum') {
    formData.value.yNum = parseInt(normalizedValue, 10).toString();
  }
  if (value === 'yNumTo') {
    formData.value.yNumTo = parseInt(normalizedValue, 10).toString();
  }
  if (value === 'xNum') {
    formData.value.xNum = parseInt(normalizedValue, 10).toString();
  }
  if (value === 'xNumTo') {
    formData.value.xNumTo = parseInt(normalizedValue, 10).toString();
  }
};

// 新建数据准备，区域/园区下拉复用列表已加载数据，无需重复请求；区域预填为菜单下发值 20260831 修改,
// 新建时状态不可编辑，固定初值：未预订/未销售/未下葬/未迁出 20260902 修改 20260916 加迁出初值,
const onCreateMounted = () => {
  roomDetailRequestId += 1;
  formData.value = {
    ...INITIAL_DATA,
    region: menuRegion,
    reserveStatus: 'statusType.reserveStatusEnum.unreserved',
    saleStatus: 'statusType.saleStatusEnum.unsold',
    intoStatus: 'statusType.intoStatusEnum.incomplet',
    transferOutStatus: 'statusType.transferOutStatusEnum.notOut',
  };
};
// 新建关闭
const formCreate = ref<{ reset: () => void } | null>(null);
const ClickCreateClose = () => {
  roomDetailRequestId += 1;
  formData.value = { ...INITIAL_DATA };
  formCreate.value?.reset();
  controlPageShow('list');
};

const ClickSingleData = () => {
  controlPageShow('single');
  formData.value.yNumTo = formData.value.yNum;
  formData.value.xNumTo = formData.value.xNum;
};
const ClickMultipleData = () => {
  controlPageShow('multiple');
  formData.value.yNumTo = formData.value.yNum;
  formData.value.xNumTo = formData.value.xNum;
};

// 新建提交：成功后刷新列表并关闭新建视图；由 ClickSubmit 与“位置含已迁出记录”确认弹窗复用 20260921 抽取
const doSubmitCreate = async (jsonbody: Partial<RoomModel>) => {
  try {
    const result = await insertRoom(jsonbody);
    // 批量建位会在事务内静默跳过已占用坐标,不回放 created/skipped 用户无法察觉“少建了”,
    // 因此有跳过时改为部分成功提醒(审查修复 20261021 P1-5),
    if (result && result.skipped > 0) {
      MessagePlugin.warning(`已新建 ${result.created} 个墓位，${result.skipped} 个坐标已存在已被跳过`);
    } else {
      MessagePlugin.success(translate('operate.createdSuccessPrompt'));
    }
    // 如果单条，单独更新暂时不做，
    getRoomData();

    ClickCreateClose();
  } catch (e) {
    logError(e);
    // 后端 4xx 已带可读语义文案(超出批量上限/坐标并发占用/编号重复),优先透出
    // (审查修复 20261021 P1-5),
    MessagePlugin.error(extractServerError(e) || translate('operate.createdFailedPrompt'));
  }
};

// 提交数据
// 确认提交防重复：首个 await 前无任何锁，双击/慢网络会并发发出两次写接口→重复记录；submitting 同步上锁并在 finally 复位 20261004 新增
const { submitting, run } = useSubmitGuard();
const ClickSubmit = () => run(submitCore);
const submitCore = async () => {
  // 将Proxy对象转换为JSON字符串,不转也可以

  if (formData.value.region === '' || formData.value.region === undefined) {
    return MessagePlugin.warning(translate('pages.room.regionPlaceholder'));
  }
  if (formData.value.park === '' || formData.value.park === undefined) {
    return MessagePlugin.warning(translate('pages.room.parkRequiredPlaceholder'));
  }
  if (formData.value.yNum === undefined) {
    return MessagePlugin.warning(translate('pages.room.yNumMessagePlugin'));
  }
  if (formData.value.yNumTo === undefined || formData.value.yNumTo === '') {
    formData.value.yNumTo = formData.value.yNum;
  }
  if (formData.value.xNum === undefined) {
    return MessagePlugin.warning(translate('pages.room.xNumMessagePlugin'));
  }
  if (formData.value.xNumTo === undefined || formData.value.xNumTo === '') {
    formData.value.xNumTo = formData.value.xNum;
  }
  if (formData.value.price === undefined || formData.value.price === null) {
    return MessagePlugin.warning(translate('pages.room.priceMessagePlugin'));
  }

  if (formData.value.saleStatus === '' || formData.value.saleStatus === undefined) {
    return MessagePlugin.warning(translate('pages.room.saleStatusPlaceholder'));
  }
  if (formData.value.intoStatus === '' || formData.value.intoStatus === undefined) {
    return MessagePlugin.warning(translate('pages.room.intoStatusPlaceholder'));
  }
  if (formData.value.roomType === '' || formData.value.roomType === undefined) {
    return MessagePlugin.warning(translate('pages.room.roomTypePlaceholder'));
  }
  // 表单已去掉修复状态,改为预定状态必填;repairStatus 提交前剔除,保留库中原值 20260902 修改,
  if (formData.value.reserveStatus === '' || formData.value.reserveStatus === undefined) {
    return MessagePlugin.warning(translate('pages.room.reserveStatusPlaceholder'));
  }

  const startYNum = Number(formData.value.yNum);
  const endYNum = Number(formData.value.yNumTo);
  const startXNum = Number(formData.value.xNum);
  const endXNum = Number(formData.value.xNumTo);

  if (endYNum < startYNum) {
    return MessagePlugin.warning(translate('pages.room.endYNumNotLessPrompt'));
  }
  if (endXNum < startXNum) {
    return MessagePlugin.warning(translate('pages.room.endXNumNotLessPrompt'));
  }
  // 多条修改范围内含已迁出的墓位时禁止提交：迁出为终态，已迁出的墓位不可修改 20260921 新增
  // 新建视图同样默认多条模式（formDataModify='2'），故加 idRoom !== 0 区分：新建允许在原已迁出位置登记（后续弹确认提示）20260921 修复
  if (formDataModify.value === '2' && formData.value.idRoom !== 0) {
    const hasTransferredOut = dataRoomList.value.some(
      (item) =>
        item.park === formData.value.park &&
        Number(item.yNum) >= startYNum &&
        Number(item.yNum) <= endYNum &&
        Number(item.xNum) >= startXNum &&
        Number(item.xNum) <= endXNum &&
        item.transferOutStatus === TRANSFER_OUT_OUT,
    );
    if (hasTransferredOut) {
      return MessagePlugin.warning(translate('pages.room.transferOutRangePrompt'));
    }
  }
  // if formDataModify

  const jsonformDataString = JSON.stringify(formData.value);
  const jsonbody = JSON.parse(jsonformDataString);
  jsonbody.modify = formDataModify.value;
  // 多条修改不更新编号，避免范围内墓位被覆写为同一编号 20260831 新增,
  if (jsonbody.modify === '2') {
    delete jsonbody.xyNumber;
  }
  // 表单已无修复状态,剔除空值避免新建/修改时覆写库中 repairStatus 20260902 新增,
  delete jsonbody.repairStatus;
  // serialNoKey/coordKey 是库端 VIRTUAL 生成列(编号/坐标唯一约束载体),列表接口整行回传后
  // 直接落 SET 会被 MySQL 以 3105 拒绝,提交前剔除(服务端语句构造器同样剔除) 20261203 新增,
  delete jsonbody.serialNoKey;
  delete jsonbody.coordKey;

  if (formData.value.idRoom === 0) {
    // 新建范围内存在已迁出的墓位记录时弹确认提示：该位置可重新登记新墓位，原迁出记录保留 20260921 新增
    const hasTransferredOut = dataRoomList.value.some(
      (item) =>
        item.park === formData.value.park &&
        Number(item.yNum) >= startYNum &&
        Number(item.yNum) <= endYNum &&
        Number(item.xNum) >= startXNum &&
        Number(item.xNum) <= endXNum &&
        item.transferOutStatus === TRANSFER_OUT_OUT,
    );
    if (hasTransferredOut) {
      const confirmDialog = DialogPlugin.confirm({
        header: translate('operate.confirm'),
        body: translate('pages.room.transferOutCreateConfirmPrompt'),
        onConfirm: () => {
          confirmDialog.hide();
          run(() => doSubmitCreate(jsonbody));
        },
        onClose: () => {
          confirmDialog.hide();
        },
      });
      return;
    }
    await doSubmitCreate(jsonbody);
  } else {
    try {
      const result = await updateRoom(jsonbody);
      // 多条修改=范围内已有墓位更新+缺失坐标补建(20261203):后端回放 updated/created,
      // 有补建时说明实际改了旧墓位几个、新建了几个，避免“范围内新增了墓位”被一句“修改成功”盖住
      if (result && result.created > 0) {
        MessagePlugin.success(`已修改 ${result.updated} 个墓位，新建 ${result.created} 个墓位`);
      } else {
        MessagePlugin.success(translate('operate.modifySuccessPrompt'));
      }
      getRoomData();
      ClickCreateClose();
    } catch (e) {
      logError(e);
      // 修改失败同样优先透出后端 4xx 语义文案(审查修复 20261021 P1-5),
      MessagePlugin.error(extractServerError(e) || translate('operate.modifyFailedPrompt'));
    }
  }
};
</script>
<style lang="less" scoped>
@import './index.less';
</style>
