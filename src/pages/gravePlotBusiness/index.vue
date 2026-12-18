<template>
  <div>
    <!-- 列表开始 -->
    <div v-show="isListShow" class="table-tree-container">
      <div class="list-tree-content gravePlotBusiness-page-content">
        <div
          class="list-common-table gravePlotBusiness-list-panel"
          :class="{ 'gravePlotBusiness-list-panel--full': hasQueried && businessCardRows.length }"
        >
          <t-form
            class="cms-card-filter-bar"
            :data="formfindData"
            :label-width="BUSINESS_BASIC_FORM_LABEL_WIDTH"
            colon
            @submit="onSubmit"
          >
            <t-row>
              <t-col :span="10">
                <!-- 筛选条件横向排列，条件之间空隙固定 24px，不随屏幕宽度变化 20260914 修改 -->
                <div class="cms-card-filter-inline">
                  <!-- 区域由墓区销售下区域三级菜单经路由下发：下拉框仅展示当前区域且不可用（不可切换）20260923 修改；
                       本页筛选行 4 项，区域/排号下拉框收窄至 120px（页面专属类），
                       204+284+204+152+间距 72≈916px < span=10 列宽约 1046px，确保排序项不窜行 20260925 修改 -->
                  <t-form-item
                    :label="$t('pages.room.region')"
                    name="region"
                    class="cms-filter-item gravePlotBusiness-filter-item-narrow"
                  >
                    <t-select
                      v-model="formfindData.region"
                      class="demo-select-base cms-filter-control gravePlotBusiness-filter-control-narrow"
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
                    class="cms-filter-item gravePlotBusiness-filter-item-narrow"
                  >
                    <t-select
                      v-model="formfindData.yNum"
                      class="demo-select-base cms-filter-control gravePlotBusiness-filter-control-narrow"
                      :placeholder="$t('pages.room.yNumSelectPlaceholder')"
                      clearable
                      @change="onSelectChange"
                    >
                      <t-option v-for="(item, index) in yNumList" :key="index" :value="item.value" :label="item.label">
                        {{ item.label }}
                      </t-option>
                    </t-select>
                  </t-form-item>
                  <!-- 排序选项：对排号升/降序展示卡片行组，默认降序；分段控件样式同首页“今天/明天”切换；
                       窄项自适应宽（不占 basic 286px），避免第 4 项携 3 个 basic 项超出筛选行宽度而窜行 20260925 修改 -->
                  <t-form-item
                    :label="$t('pages.gravePlotBusiness.sortOrder')"
                    name="sortOrder"
                    class="cms-filter-item gravePlotBusiness-filter-item-sort"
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
              </t-col>
            </t-row>
          </t-form>

          <!-- 查询后无数据时不展示卡片区，仅在筛选表单下方居中提示 20260827 修改 -->
          <div v-if="hasQueried && !businessCardRows.length" class="gravePlotBusiness-no-data">
            {{ t('common.noData') }}
          </div>

          <!-- 卡片列表区（卡片区 + 底部工具行）已拆至子组件，网格数据/缩放状态仍由本页 useCardGrid 提供，
               卡片上的详情/购墓人/下葬者/联系人/备注点击与缩放事件由本组件接回原有处理函数 20261019 结构拆分 -->
          <!-- 卡片列表区（卡片区 + 底部工具行）并入通用 RoomCardList：网格数据/缩放仍由本页 useCardGrid 提供；
               编号点击经 serial-action="detail"、信息行标题点击经 meta labelAction + @action 回本页 onCardAction 分发；
               截断口径 dots（前6字+....）同原 BusinessCardList；本页无操作行；工具行右侧颜色图例经 toolbar-legend 插槽注入、
               放大/缩小控件由组件统一持有；滚动位置经 @scroll/restoreScroll 保持 20261020 P2 S2 并入 -->
          <room-card-list
            v-if="hasQueried && businessCardRows.length"
            ref="businessRoomCardRef"
            :rows="businessCardRows"
            :zoom="businessZoom"
            :total-text="listTotalText"
            :total-count="visibleBusinessRoomList.length"
            :meta-fields="cardMetaFields"
            :card-class="cardStatusClass"
            serial-action="detail"
            truncate-mode="dots"
            @zoom-in="handleZoomIn"
            @zoom-out="handleZoomOut"
            @action="onCardAction"
            @scroll="businessCardScrollTop = $event"
          >
            <!-- 工具行左侧（记录数右侧）：四态数量统计，颜色图例仍走 toolbar-legend 20261203 新增 -->
            <template #toolbar-summary>
              <div class="gravePlotBusiness-list-toolbar__summary">
                <span class="gravePlotBusiness-summary-item">
                  {{ $t('statusType.saleStatusEnum.unsold') }}
                  <strong class="gravePlotBusiness-summary-item__value">{{ businessStatusSummary.unsold }}</strong>
                </span>
                <span class="gravePlotBusiness-summary-item">
                  {{ $t('statusType.saleStatusEnum.sold') }}
                  <strong class="gravePlotBusiness-summary-item__value">{{ businessStatusSummary.sold }}</strong>
                </span>
                <span class="gravePlotBusiness-summary-item">
                  {{ $t('statusType.intoStatusEnum.buried') }}
                  <strong class="gravePlotBusiness-summary-item__value">{{ businessStatusSummary.buried }}</strong>
                </span>
                <span class="gravePlotBusiness-summary-item">
                  {{ $t('pages.gravePlotBusiness.legendExpired') }}
                  <strong class="gravePlotBusiness-summary-item__value">{{ businessStatusSummary.expired }}</strong>
                </span>
              </div>
            </template>
            <!-- 工具行右侧：仅注入外框颜色图例（未销售橙/已预定黄/已销售绿/已下葬蓝/管理到期浅红）；
                 放大/缩小卡片控件已交 RoomCardList 组件统一持有 20261020 P2 S2 -->
            <template #toolbar-legend>
              <div class="gravePlotBusiness-list-toolbar__legend">
                <span v-if="isCardStateEnabled('unsold')" class="gravePlotBusiness-legend-item">
                  <i class="gravePlotBusiness-legend-item__swatch gravePlotBusiness-legend-item__swatch--unsold" />
                  {{ $t('statusType.saleStatusEnum.unsold') }}
                </span>
                <span v-if="isCardStateEnabled('reserved')" class="gravePlotBusiness-legend-item">
                  <i class="gravePlotBusiness-legend-item__swatch gravePlotBusiness-legend-item__swatch--reserved" />
                  {{ $t('statusType.reserveStatusEnum.reserved') }}
                </span>
                <span v-if="isCardStateEnabled('sold')" class="gravePlotBusiness-legend-item">
                  <i class="gravePlotBusiness-legend-item__swatch gravePlotBusiness-legend-item__swatch--sold" />
                  {{ $t('statusType.saleStatusEnum.sold') }}
                </span>
                <span v-if="isCardStateEnabled('buried')" class="gravePlotBusiness-legend-item">
                  <i class="gravePlotBusiness-legend-item__swatch gravePlotBusiness-legend-item__swatch--buried" />
                  {{ $t('statusType.intoStatusEnum.buried') }}
                </span>
                <span v-if="isCardStateEnabled('expired')" class="gravePlotBusiness-legend-item">
                  <i class="gravePlotBusiness-legend-item__swatch gravePlotBusiness-legend-item__swatch--expired" />
                  {{ $t('pages.gravePlotBusiness.legendExpired') }}
                </span>
              </div>
            </template>
          </room-card-list>

          <!-- 列表底部工具行（记录数/图例/缩放）已由 RoomCardList 组件统一持有，本页仅经 toolbar-legend 插槽注入图例 20260926 新增 20261020 P2 S2 并入 -->

          <!-- 删除二次确认弹窗随卡片操作行一并移除 20260923 修改 -->
        </div>
      </div>
    </div>
    <!-- 列表结束 -->
    <!-- 详情开始 -->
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
    <!-- 业务登记始（独立实现：点击购墓人标题进入，走 gravePlotBusiness 自有接口与 graveplotbusiness 表，不与墓位销售混用）20260923 修改 -->
    <!-- 业务登记（独立实现）：销售新建无 sale.create、修改销售无 sale.modify 时整表只读，
         并对应隐藏提交入口（按功能动作授权，不再按 isAccount 区分）20260924 修改 20261023 调整；
         管理费详情视图（adminfeeEditMode=detail）同样整表只读，仅保留返回/票据打印 20261217 新增 -->
    <div v-if="isCreateShow">
      <t-form
        class="base-form"
        :class="{ 'base-form-readonly': adminfeeDetailReadOnly }"
        :data="formBusinessData"
        label-align="top"
        required-mark-position="right"
        :label-width="100"
        :disabled="
          saleCreateReadOnly ||
          saleModifyReadOnly ||
          reserveCreateReadOnly ||
          reserveModifyReadOnly ||
          adminfeeDetailReadOnly
        "
      >
        <div class="form-basic-container">
          <div class="form-basic-item">
            <div class="form-basic-container-title">
              {{ formTitle }}
              <!-- 返回按钮：t-button 会注入 t-form 的 formDisabled 被 :disabled 一并禁用，
                   显式 :disabled=false 使组件级 disabled 优先于表单级，销售形态只读门控下仍可返回 20260924 修复；
                   float/margin-right 改用 backBtnStyle 统一输出（对齐口径同墓位预定页）20261011 修改 -->
              <t-button
                class="cms-back-btn"
                :style="backBtnStyle"
                theme="default"
                variant="text"
                :disabled="false"
                @click="onBackBuriedBusiness()"
              >
                {{ $t('operate.backDetail') }}
                <rollback-icon size="16px" />
              </t-button>
            </div>

            <!-- 表单内容 -->

            <!-- 下葬/联系人/备注形态水平 gutter 收窄至 32：半列宽恰为 322px，右列输入框右缘与容器右界（返回按钮）对齐；其他形态保持 62 20260923 修改 20261002 扩展至联系人/备注形态 -->
            <t-row class="info-block des" :gutter="formRowGutter">
              <!-- 只读墓位信息行已拆至子组件 RoomInfoBlock（20261020 P2 S2 巨石拆分第四批）：
                   纯展示，列经 props 传入 formRoomData/formMode；本组件根为 t-col 片段直挂父页 t-row.info-block.des，
                   文字颜色仍由全局裸类 .des span 命中（不随迁移丢失），各列 formMode 显隐口径与原内联完全一致 -->
              <room-info-block :room-data="formRoomData" :form-mode="formMode" />
              <!-- 管理费形态（墓位管理期，数据表 adminfee）：列表视图展示该墓位全部收款记录（表头“新增”入口，行内修改/删除），
                   新增/修改视图不展示列表；交互与联系人记录列表同口径，写操作走本页接口 type=adminfee 20261203 新增 -->
              <t-col v-if="formMode === 'adminfee' && adminfeeEditMode === 'list'" :span="12">
                <t-table
                  class="buried-record-table buried-record-table--adminfee"
                  :data="adminfeeRecords"
                  :columns="adminfeeColumns"
                  row-key="idAdminfee"
                  :bordered="true"
                  size="small"
                  :max-height="240"
                >
                  <!-- 起止日期库中为 datetime，统一格式化为 yyyy-mm-dd 20261203 新增 -->
                  <template #startDate="{ row }">
                    {{ formatDate(row.startDate) }}
                  </template>
                  <template #endDate="{ row }">
                    {{ formatDate(row.endDate) }}
                  </template>
                  <!-- 操作列：详情回填表单进只读详情页、修改回填表单、删除二次确认后软删该条收款记录并重排剩余管理期 20261203 新增 20261217 增详情入口；
                       详情为只读展示，不额外按功能动作控权（口径同其他页详情链接） -->
                  <template #op="{ row }">
                    <div class="record-op-links">
                      <t-link theme="primary" @click="onDetailAdminfeeRecord(row)">
                        {{ $t('operate.detail') }}
                      </t-link>
                      <t-link
                        v-if="canGrave('adminfee', 'modify')"
                        theme="primary"
                        @click="onModifyAdminfeeRecord(row)"
                      >
                        {{ $t('operate.modify') }}
                      </t-link>
                      <t-link v-if="canGrave('adminfee', 'delete')" theme="danger" @click="onDeleteAdminfeeRecord(row)">
                        {{ $t('operate.delete') }}
                      </t-link>
                    </div>
                  </template>
                </t-table>
              </t-col>
              <!-- 管理费新增/修改字段已拆至子组件 AdminfeeFormView（自原收管理费页迁入）：
                   字段列经 inject 共享本页 formAdminfeeData，付款人「选择」与电话数字过滤经事件回本页，
                   提交/校验/票据仍读本页同一份数据 20261203 迁入 -->
              <adminfee-form-view
                v-if="formMode === 'adminfee' && adminfeeEditMode !== 'list'"
                :term-years-options="termYearsOptions"
                @open-contacts="handleOpenAdminfeeContactsSelect"
                @paye-prone-change="onPayePrhoneChange"
              />
              <!-- 下葬形态：列表视图展示记录列表（含表头“新增”）；新增/修改视图不展示列表 20260924 修改 -->
              <t-col v-if="formMode === 'buried' && buriedEditMode === 'list'" :span="12">
                <t-form-item name="idBuried">
                  <t-table
                    class="buried-record-table buried-record-table--burial"
                    :data="buriedRecords"
                    :columns="buriedRecordColumns"
                    row-key="idBuried"
                    :bordered="true"
                    size="small"
                    :max-height="240"
                  >
                    <!-- 下葬日期库中为 datetime，表格统一格式化为 yyyy-mm-dd 20260923 新增 -->
                    <template #burialDate="{ row }">
                      {{ formatDate(row.burialDate) }}
                    </template>
                    <!-- 操作列：修改回填表单、删除二次确认后软删该条记录 20260923 新增；
                         idSale 有值的记录由销售开单联动生成，不展示修改/删除（去销售单修改）20260925 新增；
                         按 buried.modify / buried.delete 功能动作分别展示，不再按 isAccount 区分 20261012 新增 20261023 调整；
                         无可用操作时不再渲染 "-" 占位（那条短横线会被误看成表格线）20261023 调整, -->
                    <template #op="{ row }">
                      <div
                        v-if="!row.idSale && (canGrave('buried', 'modify') || canGrave('buried', 'delete'))"
                        class="record-op-links"
                      >
                        <t-link v-if="canGrave('buried', 'modify')" theme="primary" @click="onModifyBuriedRecord(row)">
                          {{ $t('operate.modify') }}
                        </t-link>
                        <t-link v-if="canGrave('buried', 'delete')" theme="danger" @click="onDeleteBuriedRecord(row)">
                          {{ $t('operate.delete') }}
                        </t-link>
                      </div>
                    </template>
                  </t-table>
                </t-form-item>
              </t-col>
              <!-- 维修状态从开单页墓位信息区移除 20260901 修改 -->
              <!-- 预定形态字段（联系人/电话）已拆至子组件 ReserveFormView（20261020 P2 S2 巨石拆分第四批）：
                   字段列经 inject 共享本页 formBusinessData（payer/payerPhone），提交/校验仍读本页同一份数据，口径不变 -->
              <reserve-form-view v-if="formMode === 'reserve'" @payer-phone-change="onPayerPhoneChange" />
              <!-- 收款人与编号字段（销售形态业务登记）已拆至子组件 SaleFormView（20261020 P2 S2 巨石拆分第三批）：
                   字段列经 inject 共享本页 formBusinessData（provide/inject），提交/校验/票据仍读本页同一份数据；
                   formMode/options 经 props 传入，实收金额失焦千分位、购墓人电话数字过滤经事件回本页
                   changeNumberFocus / onPayerPhoneChange；预定/下葬/联系人/备注/管理费形态不展示这些业务字段，
                   条件口径与原内联一致（管理费形态漏排除会多出一整块编号/金额/付款人输入框）20261203 修正 -->
              <sale-form-view
                v-if="
                  formMode !== 'reserve' &&
                  formMode !== 'buried' &&
                  formMode !== 'business' &&
                  formMode !== 'remark' &&
                  formMode !== 'adminfee'
                "
                :form-mode="formMode"
                :options="deceasedRelationOptions"
                @price-blur="changeNumberFocus('price', formBusinessData.realPriceString)"
                @payer-phone-change="onPayerPhoneChange"
                @open-operators="handleOpenOperatorSelect"
              />
              <!-- 联系人形态（墓位联系人页）：列表视图展示联系人记录列表（表头“新增”入口，行内修改/删除）；
                   新增/修改视图不展示列表 20260924 新增 -->
              <t-col v-if="formMode === 'business' && contactsEditMode === 'list'" :span="12">
                <t-table
                  class="buried-record-table buried-record-table--contacts"
                  :data="contactsRecords"
                  :columns="contactsBusinessColumns"
                  row-key="idContacts"
                  :bordered="true"
                  size="small"
                  :max-height="240"
                >
                  <!-- 操作列：修改回填表单、删除二次确认后软删该条联系人记录 20260924 新增 -->
                  <!-- 操作列：修改回填表单、删除二次确认后软删该条联系人记录 20260924 新增；
                       修改/删除分别按 contacts modify/delete 功能权隐藏(平台管理员/未配白名单者回退放行) 20261023 新增 -->
                  <template #op="{ row }">
                    <div class="record-op-links">
                      <t-link
                        v-if="canGrave('contacts', 'modify')"
                        theme="primary"
                        @click="onModifyContactsRecord(row)"
                      >
                        {{ $t('operate.modify') }}
                      </t-link>
                      <t-link v-if="canGrave('contacts', 'delete')" theme="danger" @click="onDeleteContactsRecord(row)">
                        {{ $t('operate.delete') }}
                      </t-link>
                    </div>
                  </template>
                </t-table>
              </t-col>
              <!-- 联系人形态新增/修改字段已拆至子组件 ContactsFormView（20261020 P2 S2 巨石拆分第四批）：
                   字段列经 inject 共享本页 formContactsData（provide/inject），提交/校验仍读本页同一份数据；
                   联系人电话数字过滤经事件回本页 onContactsPhoneChange，口径与原内联完全一致 -->
              <contacts-form-view
                v-if="formMode === 'business' && contactsEditMode !== 'list'"
                @contacts-phone-change="onContactsPhoneChange"
              />
              <!-- 下葬形态新增/修改视图字段已拆至子组件 BuriedFormView（20261020 P2 S2 巨石拆分第二批）：
                   字段列经 inject 共享本页 formBusinessData（provide/inject），逝者关系参考数据经 :options 传入，
                   联系人「选择」按钮经 @open-contacts 回本页 handleOpenContactsSelect；提交/校验仍读本页同一份数据，口径不变 20260924 新增 20261011 修改 20261020 拆分 -->
              <buried-form-view
                v-if="formMode === 'buried' && (buriedEditMode === 'add' || buriedEditMode === 'modify')"
                :options="deceasedRelationOptions"
                @open-contacts="handleOpenContactsSelect"
              />
              <!-- 安葬证设置视图字段（数据表 burial_cert，参照墓位销售页表单布局）：证件编号/持证人/电话/安葬者A/
                   下葬日期/逝者关系/合葬日期/安葬者B-D/工作单位/单位电话/住址，数据读写走 gravePlotBusiness 自有接口 type=certificate 20260927 新增；
                   证件编号与持证人只读，默认值取墓位信息 room.serialNo（原 cardno） / room.buyer（不随记录回填，始终跟当前墓位）；
                   持证人电话/逝者关系/下葬日期/安葬者A默认值从关联业务表带出（仅空字段预填）；
                   安葬者A与逝者关系互换、逝者关系与合葬日期互换、安葬者B与合葬日期互换、安葬者C与合葬日期互换
                   （逝者关系上移至下葬日期右侧，安葬者B上移至逝者关系右侧，安葬者C上移至安葬者B右侧，合葬日期下移至安葬者C原位置）20260928 修改；
                   安葬者B/C/D 并入一行：前置空占位列，B/C/D 各占 8 列，C/D 去标题，合葬日期与工作单位顺延至下两行 20260928 修改 -->
              <!-- 安葬证设置视图字段（数据表 burial_cert）已拆至子组件 CertificateFormView（20261020 P2 S2 巨石拆分第一批）：
                   字段列经 inject 共享本页 formCertData（provide/inject），布局/宽度口径与原内联完全一致；
                   逝者关系下拉参考数据经 :options 传入，安葬者A-D「选择」按钮经 @open-deceased-select 回本页
                   handleOpenCertDeceasedSelect；提交/返回/证件生成逻辑仍留本页与 useCertificateForm 20261218 新增 20261218 修改 -->
              <certificate-form-view
                v-if="formMode === 'buried' && buriedEditMode === 'certificate'"
                :options="deceasedRelationOptions"
                @open-deceased-select="handleOpenCertDeceasedSelect"
              />
              <!-- 墓位备注形态字段（唯一可编辑字段备注，30 字上限）已拆至子组件 RemarkFormView（20261020 P2 S2 巨石拆分第五批）：
                   字段列经 inject 共享本页 formRemarkData（provide/inject），保存写 room.remark、返回仍读本页同一份数据；
                   输入框宽度覆盖 remark-fullrow-input 仍留本页 :deep（穿透深层元素照常命中） -->
              <remark-form-view v-if="formMode === 'remark'" />
            </t-row>
          </div>
        </div>

        <!-- 提交区：下葬形态列表视图（纯列表）与联系人形态列表视图（纯联系人列表）不展示提交/取消按钮，
             仅新增/修改视图及安葬证设置视图（暂时同修改视图）展示；销售新建无 create 权限时整块隐藏，
             修改销售无 modify 权限时仅隐藏确认提交（保留打印票据/删除入口）20260924 修改 20260927 修改 20261023 调整 -->
        <div
          v-if="
            !saleCreateReadOnly &&
            !reserveCreateReadOnly &&
            (formMode !== 'buried' || buriedEditMode !== 'list') &&
            (formMode !== 'business' || contactsEditMode !== 'list') &&
            (formMode !== 'adminfee' || adminfeeEditMode !== 'list')
          "
          class="form-submit-container"
        >
          <div class="form-submit-sub">
            <div class="form-submit-left">
              <t-button
                v-if="
                  !saleCreateReadOnly &&
                  !saleModifyReadOnly &&
                  !reserveCreateReadOnly &&
                  !reserveModifyReadOnly &&
                  !certificateSubmitHidden &&
                  !adminfeeDetailReadOnly
                "
                theme="primary"
                class="form-submit-confirm"
                :disabled="businessSubmitted || feeSubmitted || submitting || !canSubmitCurrentForm"
                @click="ClickSubmit()"
              >
                {{ $t('operate.confirm') }}
              </t-button>

              <!-- 取消按钮：下葬形态重置表单保持当前墓位（安葬证设置视图除外，由安葬证打印A替代）；
                   联系人/管理费新增、修改或详情视图退出并回列表视图 20260923 修改 20260924 修改 20260928 修改 20261203 扩展管理费 20261217 扩展详情；
                   管理费详情页整表只读，退出属只读操作：显式 :disabled=false 使组件级 disabled 优先于表单级 -->
              <t-button
                v-if="
                  (formMode === 'buried' && buriedEditMode !== 'certificate') ||
                  (formMode === 'business' && contactsEditMode !== 'list') ||
                  (formMode === 'adminfee' && adminfeeEditMode !== 'list')
                "
                class="form-submit-cancel"
                theme="default"
                :disabled="false"
                @click="onCancelBuriedOrContacts()"
              >
                {{ $t('operate.cancel') }}
              </t-button>

              <!-- 打印票据按钮：修改模式进入即显示（表单已回填可打印当前单据），新建提交成功后显示；
                   预定/下葬/联系人/管理费形态无本按钮（管理费走下方专用打印，取收款表单与收款记录审计字段）；
                   打印为只读操作：显式 :disabled=false 使组件级 disabled 优先于表单级 20260923 修改 20260924 修改 20261023 调整 20261203 排除管理费 -->
              <t-button
                v-if="
                  formMode !== 'reserve' &&
                  formMode !== 'buried' &&
                  formMode !== 'business' &&
                  formMode !== 'remark' &&
                  formMode !== 'adminfee' &&
                  (businessSubmitted || formBusinessData.idBusiness !== 0)
                "
                class="form-submit-cancel"
                theme="default"
                :disabled="false"
                @click="printReceipt()"
              >
                {{ $t('operate.printReceipt') }}
              </t-button>

              <!-- 管理费票据打印：修改模式进入即显示（表单已回填可打印当前单据），新增提交成功后显示；
                   票据取收款表单付款人/金额/起止日期与记录审计字段（收款人=操作人、编号前缀=创建日期）20261203 新增 -->
              <t-button
                v-if="formMode === 'adminfee' && (feeSubmitted || formAdminfeeData.idAdminfee !== 0)"
                class="form-submit-cancel"
                theme="default"
                :disabled="false"
                @click="printAdminfeeReceipt()"
              >
                {{ $t('operate.printReceipt') }}
              </t-button>

              <!-- 销售删除（原“取消销售”，按钮已改名）：销售形态且已有销售记录（修改态），
                   且具备 sale.delete 功能动作时展示（可按操作员授权）；无删除权限不显示；
                   作废该墓位销售并回退状态，二次确认后执行 20261008 新增 20261023 改名/权限门控 -->
              <t-button
                v-if="formMode === 'sale' && formBusinessData.idBusiness !== 0 && canGrave('sale', 'delete')"
                class="form-submit-cancel"
                theme="warning"
                variant="outline"
                :disabled="submitting"
                @click="onClickDeleteSale()"
              >
                {{ $t('operate.delete') }}
              </t-button>

              <!-- 预定删除：预定形态且已有预定记录（修改态）、且具备 reserve.delete 功能动作时展示；
                   作废该墓位预定并回置预定状态/清空限期，二次确认后执行（样式同销售删除）20261023 新增 -->
              <t-button
                v-if="formMode === 'reserve' && formBusinessData.idBusiness !== 0 && canGrave('reserve', 'delete')"
                class="form-submit-cancel"
                theme="warning"
                variant="outline"
                :disabled="submitting"
                @click="onClickDeleteReserve()"
              >
                {{ $t('operate.delete') }}
              </t-button>
            </div>
            <!-- 安葬证打印A/B：安葬证设置视图提交行右侧并列（form-submit-sub 为 space-between，
                 右侧容器自然贴右缘）；A/B 分别复刻原 PB d_room_card_print / d_room_card_printb
                 两套套打版式，B 按单选正常/合葬切换字段集；打印为只读操作，
                 :disabled=false 使组件级 disabled 优先于表单级（同打印票据按钮）20260928 新增 20260928 修改 -->
            <div v-if="formMode === 'buried' && buriedEditMode === 'certificate'" class="form-submit-right">
              <t-button class="form-submit-cancel" theme="default" :disabled="false" @click="printBurialCertA()">
                {{ $t('pages.gravePlotBusiness.printBurialCertA') }}
              </t-button>
              <!-- 打印A右侧打印模式单选：正常打印（默认）/合葬打印，界面暂存不落库 20260928 新增 20260928 修改 -->
              <t-radio-group v-model="printCertType" class="cert-print-type">
                <t-radio value="normal">{{ $t('pages.gravePlotBusiness.normalPrint') }}</t-radio>
                <t-radio value="joint">{{ $t('pages.gravePlotBusiness.jointPrint') }}</t-radio>
              </t-radio-group>
              <t-button class="form-submit-cancel" theme="default" :disabled="false" @click="printBurialCertB()">
                {{ $t('pages.gravePlotBusiness.printBurialCertB') }}
              </t-button>
            </div>
          </div>
        </div>
      </t-form>
    </div>
    <!-- 业务登记结束 20260923 修改 -->
    <!-- 联系人选择页（下葬形态联系人字段“选择”按钮进入）：样式同下葬页，操作列选中回填联系人三字段并返回下葬表单 20260923 新增 -->
    <contacts-select-view
      v-if="isContactsSelectShow"
      :room="formRoomData"
      :records="contactsRecords"
      :columns="contactsColumns"
      :form-data="formBusinessData"
      @select="onSelectContact"
      @back="handleCloseContactsSelect"
    />
    <!-- 联系人选择页结束 20260923 新增 -->
    <!-- 付款人联系人选择页（管理费形态付款人“选择”按钮进入）：复用同一联系人选择视图，选中后回填付款人三字段并返回收款表单 20261203 新增 -->
    <contacts-select-view
      v-if="isAdminfeeContactsSelectShow"
      :room="formRoomData"
      :records="contactsRecords"
      :columns="contactsColumns"
      :form-data="formAdminfeeData"
      @select="onSelectAdminfeeContact"
      @back="handleCloseAdminfeeContactsSelect"
    />
    <!-- 付款人联系人选择页结束 20261203 新增 -->
    <!-- 安葬者选择页（安葬证设置视图安葬者A-D「选择」按钮进入）：数据为该墓位活动下葬记录（buried 表），
         选中后回填对应安葬者姓名并返回安葬证表单（buriedEditMode 仍为 certificate）20261218 新增 20261218 修改 -->
    <deceased-select-view
      v-if="isCertDeceasedSelectShow"
      :room="formRoomData"
      :records="certDeceasedRecords"
      :columns="deceasedSelectColumns"
      :form-data="formCertData"
      @select="onSelectCertDeceased"
      @back="handleCloseCertDeceasedSelect"
    />
    <!-- 安葬者选择页结束 20261218 新增 -->
    <!-- 收款人操作员选择页（销售形态收款人“选择”按钮进入）：选择本系统操作员回填收款人姓名并返回开单表单 20261204 新增 -->
    <operator-select-view
      v-if="isOperatorSelectShow"
      :room="formRoomData"
      :records="operatorRecords"
      :form-data="formBusinessData"
      @select="onSelectOperator"
      @back="handleCloseOperatorSelect"
    />
    <!-- 收款人操作员选择页结束 20261204 新增 -->
    <!-- 删除下葬记录二次确认弹窗（同下葬页，代码独立）20260923 新增 -->
    <t-dialog
      v-model:visible="confirmVisible"
      :header="dialogHeader"
      :body="confirmBody"
      :on-cancel="onCancel"
      @confirm="onConfirmDelete"
    />
    <!-- 销售删除（原“取消销售”）二次确认弹窗（管理员入口，接口限平台管理员）20261008 新增 20261023 改名 -->
    <t-dialog
      v-model:visible="deleteSaleConfirmVisible"
      :header="dialogHeader"
      :body="deleteSaleConfirmBody"
      :on-cancel="onDeleteSaleConfirmCancel"
      @confirm="onConfirmDeleteSale"
    />
    <!-- 预定删除二次确认弹窗（样式同销售删除）20261023 新增 -->
    <t-dialog
      v-model:visible="deleteReserveConfirmVisible"
      :header="dialogHeader"
      :body="deleteReserveConfirmBody"
      :on-cancel="onDeleteReserveConfirmCancel"
      @confirm="onConfirmDeleteReserve"
    />
  </div>
</template>
<script lang="ts">
export default {
  name: 'GravePlotBusiness',
};
</script>
<script setup lang="ts">
import dayjs from 'dayjs';
import { RollbackIcon } from 'tdesign-icons-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';
import { Link, MessagePlugin } from 'tdesign-vue-next';
import { computed, nextTick, onActivated, onMounted, provide, ref } from 'vue';
import { useRoute } from 'vue-router';

import type {
  GravePlotBusinessContactsModel,
  GravePlotBusinessFormType,
  GravePlotBusinessModel,
  GravePlotBusinessRoomRow,
} from '@/api/gravePlotBusiness';
import {
  cancelGravePlotBusinessSale,
  deleteGravePlotBusiness,
  getGravePlotBusinessByRoom,
  getGravePlotBusinessContacts,
  getGravePlotBusinessRoomList,
  getNextSerialNo,
  insertGravePlotBusiness,
  updateGravePlotBusiness,
} from '@/api/gravePlotBusiness';
// 管理费收款记录模型：记录列表与修改回填共用 20261203 迁入
import type { AdminfeeModel } from '@/api/model/adminfeeModel';
// 收款人选择列表模型（销售形态收款人“选择”回填用）20261204 新增
import type { OperatorSelectModel } from '@/api/model/operatorModel';
import type { RoomModel } from '@/api/model/roomModel';
import { getOperatorSelectList } from '@/api/operator';
import { getReceiptConfigForPrint } from '@/api/receiptConfig';
import { getTagList } from '@/api/taginfo';
import RoomCardList from '@/components/room-card-list/index.vue';
import type { RoomCardMetaField } from '@/components/room-card-list/types';
import RoomDetail from '@/components/room-detail/index.vue';
import { BUSINESS_BASIC_FORM_LABEL_WIDTH } from '@/constants';
// 功能级权限判定 hasFunctionPower 与后端 requireFunctionPower 同口径:墓位业务多功能集成页按 功能×动作 控制入口显隐 20261023 新增,
import {
  hasFunctionPower,
  useCardGrid,
  useCardStatusSummary,
  usePageSwitch,
  useParkRoomFilter,
  useRoomDetail,
  useSubmitGuard,
  useTabCacheName,
} from '@/hooks';
import { t, translate } from '@/locales';
import { useUserStore } from '@/store';
import { extractServerError } from '@/utils/apiError';
import type { RoomCardOverlayBData, RoomCardOverlayData } from '@/utils/burialCertificate';
import { buildRegionPrintText, buildRoomCardOverlayBHtml, buildRoomCardOverlayHtml } from '@/utils/burialCertificate';
import { getCardStatusClass, isSold, isUnsold } from '@/utils/cardStatus';
import { isCardStateEnabled } from '@/utils/cardTheme';
import { formatDate } from '@/utils/date';
import { formatPrice } from '@/utils/format';
import { logError } from '@/utils/logger';
import { openPrintTab, printHtmlInNewTab, writeAndPrint } from '@/utils/printWindow';
import type { ReceiptConfigData, ReceiptData } from '@/utils/receipt';
import { buildReceiptHtml, numToChinese } from '@/utils/receipt';

// 卡片列表区（卡片区 + 底部工具行）并入通用 RoomCardList（组件位于 @/components/room-card-list），
// 本页仅给信息行/状态外框/编号与标题点击配置，交互经 @action 回本页 onCardAction 分发 20261020 P2 S2 并入
// 管理费形态新增/修改字段列拆为页内子组件（自原收管理费页迁入），纯展示：数据经 provide/inject 共享本页 formAdminfeeData 20261203 迁入
import AdminfeeFormView from './components/AdminfeeFormView.vue';
// 下葬形态新增/修改字段列拆为页内子组件，纯展示：数据经 provide/inject 共享本页 formBusinessData，逝者关系参考经 prop、选择联系人经事件回本页 20261020 P2 S2 拆分
import BuriedFormView from './components/BuriedFormView.vue';
// 安葬证设置视图字段列（burial_cert）拆为页内子组件，纯展示：数据经 provide/inject 共享本页 formCertData，提交/返回仍留本页 20261020 P2 S2 拆分
import CertificateFormView from './components/CertificateFormView.vue';
// 联系人形态新增/修改字段列拆为页内子组件，纯展示：数据经 provide/inject 共享本页 formContactsData，电话数字过滤经事件回本页 20261020 P2 S2 拆分
import ContactsFormView from './components/ContactsFormView.vue';
// 联系人选择视图（整块独立视图）拆为页内子组件，选择/返回逻辑仍留本页，子组件纯展示 20261020 P2 #5 拆分
import ContactsSelectView from './components/ContactsSelectView.vue';
// 安葬者选择视图（安葬证设置安葬者A-D「选择」按钮进入）：数据为该墓位活动下葬记录，选择/返回逻辑仍留本页 20261218 新增
import DeceasedSelectView from './components/DeceasedSelectView.vue';
// 收款人操作员选择视图（与联系人选择视图同款交互）：列表取数/回填/返回留本页，子组件纯展示 20261204 新增
import OperatorSelectView from './components/OperatorSelectView.vue';
// 墓位备注形态字段列拆为页内子组件，纯展示：数据经 provide/inject 共享本页 formRemarkData（保存/返回仍留本页）20261020 P2 S2 拆分
import RemarkFormView from './components/RemarkFormView.vue';
// 预定形态字段列拆为页内子组件，纯展示：数据经 provide/inject 共享本页 formBusinessData（payer/payerPhone）20261020 P2 S2 拆分
import ReserveFormView from './components/ReserveFormView.vue';
// 只读墓位信息行拆为页内子组件，纯展示：数据经 props 传入 formRoomData/formMode 20261020 P2 S2 拆分
import RoomInfoBlock from './components/RoomInfoBlock.vue';
// 销售形态业务登记字段列拆为页内子组件，纯展示：数据经 provide/inject 共享本页 formBusinessData，formMode/options 经 prop、金额失焦与电话过滤经事件回本页 20261020 P2 S2 拆分
import SaleFormView from './components/SaleFormView.vue';
// 业务形态类型（表单行 gutter 窄形态名单用）20261203 新增
import type { BusinessFormMode } from './constants';
import {
  adminfeeFormDataKey,
  businessFormDataKey,
  contactsFormDataKey,
  FIND_DATA,
  INITIAL_BUSINESS_DATA,
  INITIAL_CERT_DATA,
  INITIAL_ROOM_DATA,
  remarkFormDataKey,
} from './constants';
// 管理费形态（adminfee）表单数据与三视图切换/列表拉取/回填/提交校验保存/票据打印逻辑拆至页面局部模块（自原收管理费页迁入）20261203 新增
import type { AdminfeeEditMode } from './useAdminfeeForm';
import { useAdminfeeForm } from './useAdminfeeForm';
// 下葬形态（buried）记录列表与三视图导航逻辑拆至页面局部模块，字段编辑/提交仍留本页共享逻辑 20261022 巨石拆分
import { useBuriedForm } from './useBuriedForm';
// 安葬证设置（burial_cert）表单数据与进入/刷新/保存逻辑拆至页面局部模块，模板与表单容器仍在本页 20261019 拆分
import type { BuriedEditMode } from './useCertificateForm';
import { certificateFormDataKey, useCertificateForm } from './useCertificateForm';
// 联系人形态（contacts）表单数据与三视图切换/列表拉取/回填/提交校验保存逻辑拆至页面局部模块，模板与表单容器仍在本页 20261022 巨石拆分
import type { ContactsEditMode } from './useContactsForm';
import { useContactsForm } from './useContactsForm';

// ============================================================
// 墓位业务基础页：列表卡片（人员信息）+ 详情 + 业务登记，前后端与墓位销售完全独立 20260923 修改,
// 本页将集成销售/下葬/联系人形态的业务登记，但只读写 graveplotbusiness 自有表，不与既有功能混用（避免风险）20260923 修改,
// ============================================================

// ==================== 通用：权限与视图切换 ====================
// 向tab记录登记组件真实name，修复后端路由name与组件name不一致导致切tab不保活、查询数据丢失的问题 20260828 修复,
useTabCacheName('GravePlotBusiness');

// 卡片操作行移除后权限门控(userInfo/usePermission)随之移除，恢复操作入口时需按 idMenu(103101) 重取权限 20260923 修改,
// 经办人字段不再展示，后端保存时仍自动写入当前登录用户 operator 20260916 修改,

// 卡片状态胶囊行已移除，状态配色函数 statusKey 随之移除 20260923 修改,
// 卡片状态外框类名判定（getCardStatusClass）与长文本截断（组件 truncateMode=dots）由 RoomCardList 统一持有 20261011 修改 20261020 P2 S2 并入

type FilterFormData = typeof FIND_DATA;
type RoomFormData = typeof INITIAL_ROOM_DATA;
type BusinessFormData = typeof INITIAL_BUSINESS_DATA;
// 提交数据排除实收金额字符串：金额由数值字段提交。销售日期（字段 createDate）改为随单提交（销售页可人工录入，
// 未填时后端回退为服务端审计时间，其余形态后端一律剔除该列）20261212 修改；
// type 标识业务形态决定后端落哪张数据表（sale/reserve/默认 graveplotbusiness）20260923 修改
type BusinessSubmitData = Omit<BusinessFormData, 'realPriceString'> & {
  realPrice: number;
  type?: GravePlotBusinessFormType;
};

// 安葬证表单数据类型（CertFormData/CertSubmitData）随安葬证逻辑拆至 useCertificateForm 20261019 拆分

// 三个视图互斥显示：列表 / 详情 / 新建销售开单，切换逻辑收敛于公共 usePageSwitch 20260828 梳理,
// 联系人选择页（下葬形态）：与列表/详情/登记页互斥 20260923 新增
const isListShow = ref(false);
const isDetailShow = ref(false);
const isCreateShow = ref(false);
const isContactsSelectShow = ref(false);
// 付款人联系人选择页（管理费形态）：与下葬形态联系人选择页为同一视图，但回填目标不同（付款人三字段），
// 故用独立视图 key 互斥切换，避免与下葬形态的口径混用 20261203 新增
const isAdminfeeContactsSelectShow = ref(false);
// 收款人操作员选择页（销售形态）：选择本系统操作员回填收款人姓名，独立视图 key 互斥切换 20261204 新增
const isOperatorSelectShow = ref(false);
// 安葬者选择页（安葬证设置视图）：数据为下葬记录而非联系人，回填目标为安葬者A-D姓名，
// 故同样用独立视图 key 互斥切换 20261218 新增 20261218 修改
const isCertDeceasedSelectShow = ref(false);
const { controlPageShow, scheduleControlPageShow } = usePageSwitch({
  list: isListShow,
  detail: isDetailShow,
  createModify: isCreateShow,
  contactsSelect: isContactsSelectShow,
  adminfeeContactsSelect: isAdminfeeContactsSelectShow,
  certDeceasedSelect: isCertDeceasedSelectShow,
  operatorSelect: isOperatorSelectShow,
});

// ==================== 列表：状态与筛选下拉数据 ====================
// 区域由墓区销售下区域三级菜单经路由meta下发，挂载时读取一次；
// keep-alive按fullPath区分实例，各区域tab互不影响，无需响应式监听 20260831 新增,
const menuRegion = (useRoute().meta.region as string) || '';
const formfindData = ref<FilterFormData>({ ...FIND_DATA, region: menuRegion });

// 卡片区滚动位置保持（滚动记录 + onActivated 恢复）已由本页经 RoomCardList 的 @scroll/restoreScroll 接管 20260925 新增 20261020 P2 S2 并入

// 区域/园区下拉、园区联动、排号去重、查询二次过滤收敛于公共 useParkRoomFilter 20260914 抽取
const {
  searchRoomList,
  hasQueried,
  availableParkList,
  yNumList,
  getRegionData,
  getParkData,
  onSelectChange,
  getRoomData,
  onSubmit,
} = useParkRoomFilter<GravePlotBusinessRoomRow>(
  formfindData,
  // 墓位列表改走本模块独立接口：room 联查活动预定记录带出预定人 20260923 修改,
  (park, region) => getGravePlotBusinessRoomList(park, region),
);

// ==================== 列表：卡片行分组与缩放 ====================
// 迁出状态：已迁出。已迁出的墓位不展示（迁出为终态，其展示由迁出查询页负责）20260921 新增
const TRANSFER_OUT_OUT = 'statusType.transferOutStatusEnum.out';
// 卡片列表过滤已迁出的墓位后再进入网格补位 20260921 新增
const visibleBusinessRoomList = computed(() =>
  searchRoomList.value.filter((item) => item.transferOutStatus !== TRANSFER_OUT_OUT),
);
// 卡片网格：按排分组补位/缩放控制/记录数文案统一由 useCardGrid 提供 20260914 抽取
const {
  zoom: businessZoom,
  handleZoomIn,
  handleZoomOut,
  cardRows: rawBusinessCardRows,
  totalText: listTotalText,
} = useCardGrid(visibleBusinessRoomList);

// 排序选项：对排号 yNum 升/降序，默认降序；useCardGrid 内行组固定按排号升序分组，
// 降序时反转行组（组内序号顺序不变），升序保持原序 20260925 新增
const businessCardRows = computed(() =>
  formfindData.value.sortOrder === 'asc' ? rawBusinessCardRows.value : rawBusinessCardRows.value.slice().reverse(),
);

// 底部记录数右侧的四态数量统计（未销售/已销售/已下葬/管理到期）：数据源与记录数同源（已过滤迁出），
// 判定口径（四项按各自事实独立计数、不套用着色优先级）统一在 useCardStatusSummary 内维护，
// 与墓位设置页共用同一份 20261203 抽取,
const businessStatusSummary = useCardStatusSummary(visibleBusinessRoomList);

// 卡片区已并入通用 RoomCardList，滚动容器在子组件内部，经组件 expose 的 restoreScroll 恢复（tab 往返保持滚动行）20261020 P2 S2
const businessRoomCardRef = ref<{ restoreScroll: (top: number) => void } | null>(null);
// 卡片区滚动位置（经子组件 @scroll 实时上抛记录），onActivated（tab 切回）时经 restoreScroll 恢复 20261020 P2 S2
const businessCardScrollTop = ref(0);
onActivated(() => {
  // 列表视图且有卡片数据时才恢复；详情/登记视图无卡片区不处理
  if (!isListShow.value || !businessCardRows.value.length) {
    return;
  }
  nextTick(() => {
    businessRoomCardRef.value?.restoreScroll(businessCardScrollTop.value);
  });
});

// ==================== 列表：查询与筛选事件 ====================
// 按园区+区域请求可售墓位，加载完成后才置 hasQueried，避免先闪现“暂无数据”再切换为卡片 20260827 修改,

onMounted(() => {
  getRegionData();
  getParkData();
  loadDeceasedRelationOptions();
  // 列表不再默认查询展示，需用户选择园区后手动查询 20260831 修改,
  scheduleControlPageShow('list');
});

// ==================== 详情 ====================
// 详情数据：单条墓位与活动预定/销售记录、下葬/收款/联系人记录列表，统一由 useRoomDetail 管理 20260907 修改 20260914 抽取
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

// 双击卡片打开详情：拉取 6 类详情数据后进入详情视图（同墓位销售页 handleClickDetail）20260924 新增
const handleClickDetail = async (row: GravePlotBusinessRoomRow) => {
  try {
    await loadDetail(row.idRoom);
    controlPageShow('detail');
  } catch (e) {
    logError(e);
    // 失败必须让用户看见:此前只写控制台,界面表现为“点了没反应”(审查修复 20261021 P2),
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

// 详情关闭：清空详情数据并回到列表 20260907 修改,
const ClickDetailClose = () => {
  clearDetail();
  controlPageShow('list');
};

// ==================== 业务登记（独立实现，读写 graveplotbusiness 表）20260923 修改 ====================
const formRoomData = ref<RoomFormData>({ ...INITIAL_ROOM_DATA });
const formBusinessData = ref<BusinessFormData>({ ...INITIAL_BUSINESS_DATA });
// 将业务登记表单数据 Ref 提供给拆出的 BuriedFormView 子组件（inject 共享，子组件按字段 v-model 编辑即写回同一对象，提交/校验读同一份）20261020 P2 S2 拆分
provide(businessFormDataKey, formBusinessData);

// 当前登录用户信息：票据经办人展示、新建销售收款人默认、销售只读门控等复用（声明前移至表单区，供 enterBusinessForm 调用）20261017 前移
const userStore = useUserStore();

// 墓位业务功能级权限门控:菜单名固定 gravePlotBusiness,fn 与表单 type/功能键对齐(sale/buried/contacts/reserve/certificate/remark)。
// 平台管理员及 powerConfig 为 NULL 的存量操作员由 hasFunctionPower 内部回退放行,无需在此重复判定 20261023 新增,
const canGrave = (fn: string, action: string) => hasFunctionPower('gravePlotBusiness', fn, action);
// 功能入口是否可进:该功能下至少具备一个可操作动作(进入后具体增删改仍按各动作判定)。
// remark 仅有 modify;其余功能含 create/modify(/delete),故按传入动作集合任一命中即可,
const canEnterGraveFeature = (fn: string, actions: string[]) => actions.some((action) => canGrave(fn, action));

// 新建提交成功后置灰确认按钮防重复提交，重新进入表单时重置 20260922 新增
const businessSubmitted = ref(false);

const resetBusinessForm = (idRoom = 0) => {
  businessSubmitted.value = false;
  formBusinessData.value = {
    ...INITIAL_BUSINESS_DATA,
    idRoom,
  };
};

// 表单模式：预定人按钮进入预定形态，购墓人按钮进入销售形态，下葬者按钮进入下葬形态，
// 联系人按钮进入业务登记形态，备注按钮进入墓位备注形态，管理期标题进入管理费形态 20260923 修改 20261002 修改 20261203 增补
const formMode = ref<'sale' | 'business' | 'reserve' | 'buried' | 'remark' | 'adminfee'>('business');

// 表单行 gutter：下葬/联系人/备注/管理费形态水平收窄至 32，半列宽恰为 322px，
// 右列输入框右缘与容器右界（返回按钮）对齐（同下葬修改页）；其他形态保持 62 20261002 新增 20261203 扩展管理费
const NARROW_GUTTER_MODES: BusinessFormMode[] = ['buried', 'business', 'remark', 'adminfee'];
const formRowGutter = computed(() => (NARROW_GUTTER_MODES.includes(formMode.value) ? [32, 5] : [62, 5]));

// 返回按钮右缘对齐右列输入框右缘（口径同墓位预定页 20261011）：字段行左右各外扩 gutter/2，
// 故右列输入框右缘 = 内容宽一半 + gutter/2 + 322（cms-form-inputs-fixed 定宽），
// 按钮 float:right 默认贴内容宽右界，用 margin-right 补上这段差值即可严格重合；
// 本形态 gutter 在 62/32 间切换，差值跟着算：结果就是「内容宽一半 - （322 + gutter/2）」，正值左移、负值右移，不依赖表单具体宽度 20261011 新增,
const backBtnStyle = computed(() => `float: right; margin-right: calc(50% - ${322 + formRowGutter.value[0] / 2}px);`);

// 逝者关系下拉参考数据：取 taginfo 表 tagType=deceasedRelation（选择设置页维护），
// 销售形态输入框可选择也可自由输入（t-select filterable+creatable）20261003 新增
const deceasedRelationOptions = ref<{ label: string; value: string }[]>([]);
const loadDeceasedRelationOptions = async () => {
  try {
    const { list } = await getTagList();
    deceasedRelationOptions.value = list
      .filter((item) => item.tagType === 'deceasedRelation')
      .map((item) => ({ label: item.tagName, value: item.tagName }));
  } catch (e) {
    logError(e);
    // 失败必须让用户看见:此前只写控制台,界面表现为“点了没反应”(审查修复 20261021 P2),
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

// ==================== 下葬形态：记录选择表格与联系人选择（同下葬页修改页，代码独立）20260923 新增 ====================
// 该墓位活动下葬记录列表 buriedRecords 随下葬导航逻辑拆至 useBuriedForm（本页在下方解构复用同一 ref）20261022 巨石拆分
// 下葬形态三视图：list=列表视图（墓位信息+记录列表，无输入框）、add=新增视图（空表单，无列表）、
// modify=修改视图（数据带入，无列表）；点表头“新增”/行内“修改”进入，提交/取消/返回回列表视图 20260924 修改
// certificate=安葬证设置视图（点表头“证件”进入）：暂时内容同修改视图（数据带入，后续将调整）20260927 新增
const buriedEditMode = ref<BuriedEditMode>('list');
// 安葬证打印模式：'normal'正常打印（默认）/'joint'合葬打印；界面暂存供后续打印A逻辑取值，不落库 20260928 新增
const printCertType = ref<'normal' | 'joint'>('normal');
// 证件按钮词条：提前取出缩短表头渲染行（单行调用超 prettier 120 行宽与列表换行规则冲突）20260927 新增
const buriedCertificateText = translate('pages.gravePlotBusiness.certificate');
const buriedRecordColumns: PrimaryTableCol[] = [
  { title: translate('pages.gravePlotBusiness.deceased'), colKey: 'deceased' },
  // 安葬者身份证号列加宽至 200px，确保 18 位号码完整显示（同下葬页）
  { title: translate('pages.gravePlotBusiness.deceasedIDCard'), colKey: 'deceasedIDCard', width: 200 },
  // 下葬日期列加 className/thClassName：供页面 less 去掉本列右边框（与操作列之间不画竖线）20261012 新增
  {
    title: translate('pages.gravePlotBusiness.burialDate'),
    colKey: 'burialDate',
    className: 'buried-col-date',
    thClassName: 'buried-col-date',
  },
  // 操作列表头改为“新增”“证件”两个链接按钮（同款 t-link，间距同行内操作列）：
  // 新增点击清空表单新增下葬记录；证件进入安葬证设置视图（内容暂时同修改视图，后续调整）20260923 修改 20260927 修改
  {
    colKey: 'op',
    width: 110,
    align: 'center',
    // 操作列加 className/thClassName：供页面 less 去掉本列左边框（TDesign bordered 逐格 border-left 会在此画线）20261012 新增
    className: 'buried-col-op',
    thClassName: 'buried-col-op',
    title: (h) =>
      h('div', { class: 'record-op-links' }, [
        // 新增链接仅在下葬 create 有权时呈现;证件链接是安葬证设置的唯一入口，仅具 certificate.modify 才可进入
        // (权限页已去掉安葬证“新建”动作，安葬证保存统一按 modify 控权)20261023 新增 20261023 调整,
        ...(canGrave('buried', 'create')
          ? [h(Link, { theme: 'primary', onClick: handleClickBuriedAdd }, () => translate('operate.add'))]
          : []),
        ...(canGrave('certificate', 'modify')
          ? [h(Link, { theme: 'primary', onClick: openCertificateView }, () => buriedCertificateText)]
          : []),
      ]),
  },
];

// ==================== 联系人形态（墓位联系人页）：记录列表与三视图（同下葬页交互，代码独立）20260924 新增 ====================
// 联系人形态三视图：list=列表视图（墓位信息+业务字段+联系人列表）、add=新增联系人（空表单）、
// modify=修改联系人（数据带入）；点表头“新增”/行内“修改”进入，提交/取消/返回回列表视图
const contactsEditMode = ref<ContactsEditMode>('list');
// 联系人形态表单数据与三视图切换/列表拉取/回填/提交校验保存逻辑拆至页面局部模块 useContactsForm，本页仅保留模板绑定 20261022 巨石拆分
// contactsRecords（联系人列表视图表格与「选择」页共用同一份数据）随逻辑一并由该模块持有并返回
const {
  formContactsData,
  contactsRecords,
  loadContactsRecords,
  refreshContactsStay,
  onModifyContactsRecord,
  handleClickContactsAdd,
  onCancelContacts,
  onContactsPhoneChange,
  saveContacts,
} = useContactsForm({ formRoomData, formBusinessData, contactsEditMode, getRoomData });
// 将联系人表单数据 Ref 提供给拆出的 ContactsFormView 子组件（inject 共享，子组件按字段 v-model 编辑即写回同一对象，提交/校验读同一份）20261020 P2 S2 拆分
provide(contactsFormDataKey, formContactsData);
// 联系人记录列表列：联系人/电话/身份证号 + 操作列（表头“新增”入口，行内修改/删除，同下葬页记录列表交互）
// 身份证号列加 className/thClassName：供页面 less 去掉本列右边框（与操作列之间不画竖线，同下葬日期列做法）20261023 调整,
const contactsBusinessColumns: PrimaryTableCol[] = [
  { title: translate('pages.gravePlotBusiness.contacts'), colKey: 'contacts' },
  { title: translate('pages.gravePlotBusiness.contactsPhone'), colKey: 'contactsPhone', width: 140 },
  {
    title: translate('pages.gravePlotBusiness.contactsIDCard'),
    colKey: 'contactsIDCard',
    width: 180,
    className: 'contacts-col-idcard',
    thClassName: 'contacts-col-idcard',
  },
  {
    colKey: 'op',
    width: 110,
    align: 'center',
    // 操作列加 className/thClassName：供页面 less 去掉本列左边框（TDesign bordered 逐格 border-left 会在此画线）20261023 调整,
    className: 'contacts-col-op',
    thClassName: 'contacts-col-op',
    title: (h) =>
      // 联系人新增入口按 contacts create 权隐藏(平台管理员/未配白名单者回退放行)；
      // 无新增权时不再渲染 "-" 占位（那条短横线会被误看成表格线）20261023 调整,
      canGrave('contacts', 'create')
        ? h(Link, { theme: 'primary', onClick: handleClickContactsAdd }, () => translate('operate.add'))
        : '',
  },
];

// ==================== 管理费形态（墓位管理期，数据表 adminfee）：记录列表与三视图（同联系人交互）20261203 迁入 ====================
// 管理费形态三视图：list=列表视图（墓位信息+收款记录列表）、add=新增收款（空表单）、
// modify=修改收款（数据带入）；点表头“新增”/行内“修改”进入，提交/取消/返回回列表视图
const adminfeeEditMode = ref<AdminfeeEditMode>('list');
// 收款保存/删除成功后按刷新后的卡片行回填本页管理期起止日期：后端在事务内按费用链重排并把链尾回写 room.endDate（room.startDate 不再被收款变动覆盖），
// getRoomData 刷新后的卡片行即最新值；不回填会让同一形态内的下一次“新增”仍以进入时的旧到期日作为起始日，
// 预览与库值不一致（后端仍会重排纠正，但展示错误）20261203 补充
const syncFormRoomPeriod = () => {
  const latest = searchRoomList.value.find((item) => item.idRoom === formRoomData.value.idRoom);
  if (!latest) {
    return;
  }
  formRoomData.value.startDate = latest.startDate ?? '';
  formRoomData.value.endDate = latest.endDate ?? '';
};
// 收款表单数据与三视图切换/列表拉取/回填/提交校验保存/票据打印逻辑拆至页面局部模块 useAdminfeeForm（自原收管理费页迁入），本页仅保留模板绑定
// adminfeeRecords（收款记录列表）与 termYearsOptions（缴费年限候选）随逻辑一并由该模块持有并返回
const {
  formAdminfeeData,
  adminfeeRecords,
  feeSubmitted,
  termYearsOptions,
  resetAdminfeeForm,
  loadAdminfeeRecords,
  handleClickAdminfeeAdd,
  onModifyAdminfeeRecord,
  onDetailAdminfeeRecord,
  onCancelAdminfee,
  onPayePrhoneChange,
  saveAdminfee,
  removeAdminfeeRecord,
  printAdminfeeReceipt,
} = useAdminfeeForm({ formRoomData, adminfeeEditMode, getRoomData, syncRoomPeriod: syncFormRoomPeriod });
// 将收款表单数据 Ref 提供给拆出的 AdminfeeFormView 子组件（inject 共享，子组件按字段 v-model 编辑即写回同一对象，提交/校验读同一份）
provide(adminfeeFormDataKey, formAdminfeeData);
// 收款记录列表列：付款人/金额/缴费年限/起止日期 + 操作列（表头“新增”入口，行内修改/删除，同联系人记录列表交互）；
// 备注列已去掉，字段仍保留在收款表单中；缴费年限列前移到收款金额之后 20261203 调整
const adminfeeColumns: PrimaryTableCol[] = [
  { title: translate('pages.adminfee.payer'), colKey: 'payer', ellipsis: true },
  { title: translate('pages.adminfee.payAmount'), colKey: 'payAmount', width: 100 },
  { title: translate('pages.adminfee.termYears'), colKey: 'termYears', width: 90 },
  { title: translate('pages.adminfee.startDate'), colKey: 'startDate', width: 120 },
  // 结束日期列加 className/thClassName：供页面 less 去掉本列右边框（与操作列之间不画竖线）20261203 新增
  {
    title: translate('pages.adminfee.endDate'),
    colKey: 'endDate',
    width: 120,
    className: 'adminfee-col-enddate',
    thClassName: 'adminfee-col-enddate',
  },
  {
    colKey: 'op',
    // 列宽 110 → 150：行内新增「详情」链接后三个链接（详情/修改/删除）需更宽位置，
    // 付款人列（唯一自适应列、带 ellipsis）相应收窄 20261217 调整
    width: 150,
    align: 'center',
    // 操作列加 className/thClassName：供页面 less 去掉本列左边框（TDesign bordered 逐格 border-left 会在此画线）20261203 新增
    className: 'adminfee-col-op',
    thClassName: 'adminfee-col-op',
    // 操作列表头“新增”链接按 adminfee create 权隐藏；无新增权时不渲染占位
    title: (h) =>
      canGrave('adminfee', 'create')
        ? h(Link, { theme: 'primary', onClick: handleClickAdminfeeAdd }, () => translate('operate.add'))
        : '',
  },
];

// 点击卡片管理期标题：进入管理费形态列表视图（墓位信息取自卡片行全量字段，免二次请求），
// 并拉取该墓位全部收款记录；入口不再按下葬状态置灰（20261212 改锚：链首为销售日期优先，未下葬同样可收款）20261203 迁入
const handleClickAdminfee = async (row: GravePlotBusinessRoomRow) => {
  formMode.value = 'adminfee';
  adminfeeEditMode.value = 'list';
  adminfeeRecords.value = [];
  resetAdminfeeForm(row.idRoom);
  formRoomData.value = {
    ...row,
    xNum: String(row.xNum ?? ''),
    yNum: String(row.yNum ?? ''),
  };
  controlPageShow('createModify');
  await loadAdminfeeRecords(row.idRoom);
};

// 表单标题随模式切换：预定/销售/下葬形态新建与修改统一固定标题（“墓位预定”/“墓位销售”/“墓位下葬”，同既有页面）；
// 联系人（业务登记）形态统一固定标题“墓位联系人”；墓位备注形态固定标题“墓位备注”；管理费形态固定标题“管理费收款” 20260923 修改 20260924 修改 20261002 修改 20261203 增补
const formTitle = computed(() => {
  if (formMode.value === 'reserve') {
    return translate('pages.gravePlotBusiness.reserveTitle');
  }
  if (formMode.value === 'sale') {
    return translate('pages.gravePlotBusiness.saleTitle');
  }
  if (formMode.value === 'buried') {
    // 安葬证设置视图：标题改为“安葬证设置”（内容暂时同修改视图，后续调整）20260927 新增
    if (buriedEditMode.value === 'certificate') {
      return translate('pages.gravePlotBusiness.certificateTitle');
    }
    return translate('pages.gravePlotBusiness.buriedTitle');
  }
  // 墓位备注（修改）页：同墓位联系人页交互，单字段编辑 20261002 新增
  if (formMode.value === 'remark') {
    return translate('pages.gravePlotBusiness.remarkTitle');
  }
  // 管理费（墓位管理期）页：同墓位联系人页交互，收款记录列表 + 新增/修改表单 20261203 新增
  if (formMode.value === 'adminfee') {
    return translate('pages.gravePlotBusiness.adminfeeTitle');
  }
  return translate('pages.gravePlotBusiness.contactTitle');
});

// 点击人员操作按钮（联系人）：卡片行数据即墓位全量字段（/room-list SELECT r.*）
// 直接回填墓位信息区免二次请求；有活动业务记录回填为“修改”，无则空表单为“新建”；
// 进入即回列表视图并拉取联系人记录列表 20260923 修改 20260924 修改
// 卡顿排查优化 20261005：联系人列表页仅剩“墓位信息 + 联系人列表”，模板 formMode!=='business' 判定下不展示任何业务登记字段，
// 原实现先 await enterBusinessForm（内部 await fillBusinessForm 串行请求一次 graveplotbusiness 业务记录，数据本页用不到）
// 再 await 拉联系人——两次串行往返叠加、且视图切换被卡在首个无用请求之后，导致点击联系人后明显卡顿；
// 改为参照 handleClickRemark：同步准备墓位信息并立即切视图，只拉取联系人列表一次 20261005 修改
const handleClickPerson = async (row: GravePlotBusinessRoomRow) => {
  formMode.value = 'business';
  contactsEditMode.value = 'list';
  contactsRecords.value = [];
  resetBusinessForm(row.idRoom);
  formRoomData.value = {
    ...row,
    xNum: String(row.xNum ?? ''),
    yNum: String(row.yNum ?? ''),
  };
  controlPageShow('createModify');
  await loadContactsRecords(row.idRoom);
};

// 点击购墓人按钮：进入销售形态表单——样式内容同墓位销售页（有销售信息“修改销售”、无则“销售墓位”），
// 但数据判定与读写仍走 graveplotbusiness 自有表，不碰 sale 20260923 新增
const handleClickBuyer = async (row: GravePlotBusinessRoomRow) => {
  formMode.value = 'sale';
  enterBusinessForm(row);
};

// 预定人卡片行已移除，进入预定形态表单的入口（原 handleClickReserve）随之移除 20261002 修改,
// 20261023 恢复：卡片“预定期”标题改为按钮，预定新建/修改/删除统一由本页承接（旧独立预定页下线），
// 20261023 入口可用性只受销售状态约束：已销售墓位不可再进预定表单（卡片入口已置灰，此处再兜底拦截）,
const handleClickReserve = async (row: GravePlotBusinessRoomRow) => {
  if (isSold(row.saleStatus)) {
    return;
  }
  formMode.value = 'reserve';
  await enterBusinessForm(row);
  // 预定形态无金额字段（同原预定页），清空默认带入/回填的实收金额 20261023 新增
  formBusinessData.value.realPriceString = '';
};

// 点击下葬者按钮：进入下葬形态表单——内容同下葬页修改页（记录选择表格 + 安葬者/下葬日期/联系人等），
// 数据判定与读写走自有接口读写 buried 表（多记录时默认选中最新一条，可单选切换）20260923 修改
const handleClickBuried = async (row: GravePlotBusinessRoomRow) => {
  formMode.value = 'buried';
  // 清空上一墓位的下葬记录与联系人选择数据，避免残留；进入即回到列表视图（默认展示记录列表）20260923 修改 20260924 修改
  buriedRecords.value = [];
  contactsRecords.value = [];
  buriedEditMode.value = 'list';
  await enterBusinessForm(row);
  // 下葬形态无金额字段（同下葬页），清空默认带入/回填的实收金额 20260923 新增
  formBusinessData.value.realPriceString = '';
};

// 将墓位备注表单数据 Ref 提供给拆出的 RemarkFormView 子组件（inject 共享，保存/返回读同一份）20261020 P2 S2 拆分
const formRemarkData = ref<{ idRoom: number; remark: string }>({ idRoom: 0, remark: '' });
provide(remarkFormDataKey, formRemarkData);

// 点击备注按钮：进入墓位备注（修改）页——同墓位联系人页交互，仅一个可编辑字段备注；
// 卡片行数据即墓位全量字段（/room-list SELECT r.*），备注直接回填免二次请求 20261002 新增
const handleClickRemark = (row: GravePlotBusinessRoomRow) => {
  formMode.value = 'remark';
  businessSubmitted.value = false;
  formRoomData.value = {
    ...row,
    xNum: String(row.xNum ?? ''),
    yNum: String(row.yNum ?? ''),
  };
  formRemarkData.value = { idRoom: row.idRoom, remark: String(row.remark ?? '') };
  controlPageShow('createModify');
};

// ==================== 卡片列表（RoomCardList 子组件）差异配置 ====================
// S2 并入通用 RoomCardList：本页信息行标题中购墓人/下葬者/联系人/备注为可点击链接（labelAction），
// 上抛 action 回本页 onCardAction 分发到既有 handleClickXxx（处理逻辑一字未改）；预定期/管理期为可点击入口；
// 下葬者/联系人标题在未销售时置灰不可点（labelDisabled 同原 BusinessCardList 门控）20261020 P2 S2
const cardMetaFields: RoomCardMetaField[] = [
  {
    labelKey: 'pages.room.buyer',
    field: 'buyer',
    format: 'text',
    labelAction: 'buyer',
    // 无任何销售功能动作时置灰入口(平台管理员/未配置白名单者由 canGrave 回退放行)；
    // 删除动作也纳入入口判定，使仅有 sale.delete 的操作员能进入已有销售记录执行删除 20261023 新增/调整,
    labelDisabled: () => !canEnterGraveFeature('sale', ['create', 'modify', 'delete']),
  },
  {
    labelKey: 'pages.room.buriedPerson',
    field: 'deceased',
    format: 'truncate',
    labelAction: 'buried',
    labelDisabled: (row: RoomModel) =>
      isUnsold(row.saleStatus) || !canEnterGraveFeature('buried', ['create', 'modify', 'delete']),
  },
  {
    labelKey: 'pages.room.contacts',
    field: 'contacts',
    format: 'truncate',
    labelAction: 'person',
    labelDisabled: (row: RoomModel) =>
      isUnsold(row.saleStatus) || !canEnterGraveFeature('contacts', ['create', 'modify', 'delete']),
  },
  {
    labelKey: 'pages.gravePlotBusiness.reservationPeriod',
    field: 'reservationExpireDate',
    format: 'date',
    labelAction: 'reserve',
    // 预定期入口仅受销售状态约束：已销售墓位置灰不可点（无论是否残留预定记录）；未销售墓位（含已预定与历史脏值）均可进入，
    // 进入后的新建/修改/删除再按 reserve.create/modify/delete 做只读与按钮显隐，越权写由后端 403 保定 20261023 调整,
    labelDisabled: (row: RoomModel) => isSold(row.saleStatus),
  },
  // 管理期：点击进入管理费形态（收款记录新增/修改/删除，原独立收管理费页入口已迁入本页）20261203 调整；
  // 20261212 改锚：链首由下葬日期改为销售日期优先，收款不再依赖下葬事实，故不再按 intoStatus 置灰入口；
  // 无任何管理费动作时仍置灰
  {
    labelKey: 'pages.adminfee.period',
    field: 'endDate',
    format: 'date',
    labelAction: 'adminfee',
    labelDisabled: () => !canEnterGraveFeature('adminfee', ['create', 'modify', 'delete']),
  },
  {
    labelKey: 'pages.gravePlotBusiness.remark',
    field: 'remark',
    format: 'truncate',
    labelAction: 'remark',
    // 备注仅有 modify 动作:无备注修改权时置灰入口 20261023 新增,
    labelDisabled: () => !canEnterGraveFeature('remark', ['modify']),
  },
];
// 每卡状态外框：前缀改中性 roomcard 以匹配 RoomCardList scoped 内实体化的外框类（色值仍走全局 card-color 变量，视觉不变）
const cardStatusClass = (row: RoomModel) => getCardStatusClass('roomcard', row, { withUnsold: true });
// RoomCardList 上抛的动作名（编号点击 detail + 各标题 buyer/buried/person/remark）回本页分发到既有处理函数；
// 组件 emit 的行数据为 RoomModel，本行实为 /room-list 全量字段，转回 GravePlotBusinessRoomRow 供原有 handler 使用 20261020 P2 S2
const onCardAction = (name: string, row: RoomModel) => {
  const businessRow = row as GravePlotBusinessRoomRow;
  switch (name) {
    case 'detail':
      handleClickDetail(businessRow);
      break;
    case 'buyer':
      handleClickBuyer(businessRow);
      break;
    case 'buried':
      handleClickBuried(businessRow);
      break;
    case 'person':
      handleClickPerson(businessRow);
      break;
    case 'remark':
      handleClickRemark(businessRow);
      break;
    case 'reserve':
      handleClickReserve(businessRow);
      break;
    case 'adminfee':
      handleClickAdminfee(businessRow);
      break;
    default:
      break;
  }
};

// 新建销售取号预填：调用后端按区域取区内最大编号+1（定宽6位）填入编号字段（仍可手改）；
// 取号失败不阻断进入表单，编号留空由用户自行填写 20261012 新增
const prefillSaleSerialNo = async (region: string) => {
  if (region === '') {
    return;
  }
  try {
    const { list } = await getNextSerialNo(region);
    const nextNo = list && list.length > 0 ? String(list[0].nextNo ?? '') : '';
    if (nextNo !== '') {
      formBusinessData.value.serialNo = nextNo;
    }
  } catch (e) {
    logError(e);
  }
};

// 活动预定判定：预定状态为已预定，且预定限期不早于今天（含当天，按日期比较）；限期缺失视为非活动预定
// （预定登记已强制填写限期）20261130 新增,
const isActiveReserveRoom = (row: GravePlotBusinessRoomRow) => {
  if (row.reserveStatus !== 'statusType.reserveStatusEnum.reserved' || !row.reservationExpireDate) {
    return false;
  }
  const expireDay = dayjs(row.reservationExpireDate);
  return expireDay.isValid() && !expireDay.isBefore(dayjs(), 'day');
};

// 进入表单公共流程：重置表单 + 回填墓位信息区 + 按墓位查活动记录回填（无记录则保持新建空表单）20260923 抽取
const enterBusinessForm = async (row: GravePlotBusinessRoomRow) => {
  resetBusinessForm(row.idRoom);
  formRoomData.value = {
    ...row,
    xNum: String(row.xNum ?? ''),
    yNum: String(row.yNum ?? ''),
  };
  // 实收金额默认等于墓位价格，仍可手动修改；priceString 列已删，由数值 price 格式化 20260910 修改,
  formBusinessData.value.realPriceString = formatPrice(row.price);
  // 代码独立但数据表复用原有表：销售形态查 sale、预定形态查 reserve、下葬形态查 buried（倒序取最新一条）、默认 graveplotbusiness 20260923 修改
  const formType: GravePlotBusinessFormType | undefined =
    formMode.value === 'sale' || formMode.value === 'reserve' || formMode.value === 'buried'
      ? formMode.value
      : undefined;
  await fillBusinessForm(row.idRoom, formType);
  // 新建销售预填编号：无活动记录(idBusiness===0)时按区域取号（区内最大值+1、定宽6位）填入编号字段，仍可手改；
  // 修改已有销售(idBusiness!==0)保留原编号不重取 20261012 新增
  if (formMode.value === 'sale' && formBusinessData.value.idBusiness === 0) {
    // 新建销售收款人默认当前登录人姓名（仍可手改）；修改已有销售(idBusiness!==0)保留记录原值不覆盖 20261017 新增
    formBusinessData.value.payee = String(userStore.userName ?? '');
    // 新建销售的销售日期（字段 createDate）默认当天（仍可手改/清空）；修改已有销售由 fillBusinessForm 回填记录原值 20261212 新增
    formBusinessData.value.createDate = dayjs().format('YYYY-MM-DD');
    await prefillSaleSerialNo(String(row.region ?? ''));
    // 预定转销售：活动预定（已预定且预定限期未过）的墓位，购墓人/购墓人电话默认取活动预定记录的
    // 联系人/电话（reserve.liaison/liaisonPhone，即卡片预定人），仍可手改；未预定或已过期不预填 20261130 新增,
    if (isActiveReserveRoom(row)) {
      formBusinessData.value.payer = String(row.reserver ?? '');
      formBusinessData.value.payerPhone = String(row.reserverPhone ?? '');
    }
  }
  controlPageShow('createModify');
};

// 按墓位查询当前活动业务记录（type 决定查哪张表），回填表单可编辑字段及 idBusiness（无记录则保持新建空表单）20260923 修改
const fillBusinessForm = async (idRoom: number, type?: GravePlotBusinessFormType) => {
  try {
    const { list } = await getGravePlotBusinessByRoom(idRoom, type);
    // 下葬形态：始终用最新列表覆盖记录表格（含空列表，删除最后一条后清空表格）20260924 修改
    if (type === 'buried') {
      buriedRecords.value = list ?? [];
    }
    if (!list || list.length === 0) {
      return;
    }
    const record = list[0];
    formBusinessData.value = {
      idBusiness: record.idBusiness,
      idRoom,
      realPrice: record.realPrice ?? 0,
      // 实收金额允许为 0：真值判断会把 0 当空，改判空使 0 回填显示为 "0" 20260924 修改
      realPriceString: record.realPrice != null ? formatPrice(record.realPrice) : '',
      payer: record.payer ?? '',
      payerPhone: record.payerPhone ?? '',
      // 预定限期：库列为 datetime，日期控件只认 yyyy-MM-dd；旧记录未填时为空由用户补选 20261023 新增,
      reservationExpireDate: formatDate(record.reservationExpireDate ?? ''),
      remark: record.remark ?? '',
      payerIDCard: record.payerIDCard ?? '',
      payee: record.payee ?? '',
      serialNo: record.serialNo ?? '',
      // 安葬者三字段：销售形态按 idSale 联查 buried 带出；下葬形态直接由 buried 记录带出 20260923 修改,
      deceased: record.deceased ?? '',
      // 死亡日期：库列为 datetime（联查/SELECT * 回传 ISO 串），日期控件只认 yyyy-MM-dd，无 buried 记录或未填时为空 20261011 新增,
      deathDate: formatDate(record.deathDate ?? ''),
      // 下葬日期：库列同为 datetime，与死亡日期一致经 formatDate 归一为 yyyy-MM-dd，否则修改回填时日期控件解析不了 ISO 串显示为空 20261018 新增,
      burialDate: formatDate(record.burialDate ?? ''),
      deceasedIDCard: record.deceasedIDCard ?? '',
      // 逝者关系：销售形态联查 buried 带出（仅销售表单录入）20260924 新增,
      deceasedRelation: record.deceasedRelation ?? '',
      // 联系人三字段：下葬形态由 buried 记录带出（buried 表列名 contactsphone 全小写）20260923 新增,
      contacts: record.contacts ?? '',
      contactsphone: record.contactsphone ?? '',
      contactsIDCard: record.contactsIDCard ?? '',
      // 销售日期（字段 createDate，库列同为 datetime）：票据编号取 yyyymm 前缀 20260922 新增,
      // 销售页开放该字段录入后需给日期控件供值，与死亡/下葬日期一致经 formatDate 归一为 yyyy-MM-dd 20261212 修改
      createDate: formatDate(record.createDate ?? ''),
    };
  } catch (e) {
    logError(e);
  }
};

// 下葬形态提交/删除后停留刷新（refreshBuriedStay）随下葬导航逻辑拆至 useBuriedForm 20261022 巨石拆分

// 返回按钮分级：下葬新增/修改视图先回列表视图（含列表，回填最新记录）；联系人/管理费新增或修改视图回列表视图；
// 列表视图及其他形态直接回列表页 20260924 修改 20261203 扩展管理费
const onBackBuriedBusiness = () => {
  if (formMode.value === 'buried' && buriedEditMode.value !== 'list') {
    buriedEditMode.value = 'list';
    const record = buriedRecords.value[0];
    if (record) {
      fillBuriedFormRecord(record);
    }
    return;
  }
  if (formMode.value === 'business' && contactsEditMode.value !== 'list') {
    contactsEditMode.value = 'list';
    return;
  }
  if (formMode.value === 'adminfee' && adminfeeEditMode.value !== 'list') {
    adminfeeEditMode.value = 'list';
    return;
  }
  ClickCreateClose();
};

// ==================== 下葬形态：记录单选切换/回填（fillBuriedFormRecord/onModifyBuriedRecord）随下葬导航逻辑拆至 useBuriedForm 20261022 巨石拆分 ====================

// ==================== 联系人形态：拉取/刷新/回填/新增/修改/取消逻辑已拆至 useContactsForm（本页经上方解构使用）20261022 巨石拆分 ====================
// 提交区取消按钮分发：下葬形态重置表单，联系人/管理费新增或修改视图退出回列表视图 20260924 新增 20261203 扩展管理费
const onCancelBuriedOrContacts = () => {
  if (formMode.value === 'business' && contactsEditMode.value !== 'list') {
    onCancelContacts();
    return;
  }
  if (formMode.value === 'adminfee' && adminfeeEditMode.value !== 'list') {
    onCancelAdminfee();
    return;
  }
  onCancelBuried();
};

// ==================== 记录删除（下葬/联系人/管理费操作列“删除”，二次确认弹窗）20260923 新增 ====================
// 删除二次确认弹窗：下葬/联系人/管理费收款记录共用（type 区分文案与删除参数）20260924 修改 20261203 扩展管理费
const confirmVisible = ref(false);
const deleteTarget = ref<
  | { type: 'buried'; idBuried: number; idRoom: number }
  | { type: 'contacts'; idContacts: number; idRoom: number }
  | { type: 'adminfee'; idAdminfee: number; idRoom: number }
  | null
>(null);
const dialogHeader = translate('operate.deleteDataCPrompt');
const confirmBody = computed(() => {
  if (!deleteTarget.value) {
    return '';
  }
  const { park, yNum, xNum } = formRoomData.value;
  const prefix = `${translate('operate.deleteDataAPrompt')}${park}${yNum}${translate('operate.row')}${xNum}`;
  const type = deleteTarget.value.type;
  if (type === 'contacts') {
    return prefix + translate('pages.gravePlotBusiness.deleteContactsInfoPrompt');
  }
  if (type === 'adminfee') {
    // 收款记录删除后后端按费用链重排剩余管理期，文案沿用原收管理费页删除提示
    return prefix + translate('pages.adminfee.deleteInfoPrompt');
  }
  return prefix + translate('pages.gravePlotBusiness.deleteBuriedInfoPrompt');
});
const onCancel = () => {
  deleteTarget.value = null;
};

// 操作列“删除”：记录待删除目标并打开二次确认 20260923 新增
const onDeleteBuriedRecord = (record: GravePlotBusinessModel) => {
  deleteTarget.value = {
    type: 'buried',
    idBuried: record.idBuried ?? record.idBusiness,
    idRoom: record.idRoom,
  };
  confirmVisible.value = true;
};

// 联系人操作列“删除”：记录待删除联系人并打开二次确认 20260924 新增
const onDeleteContactsRecord = (record: GravePlotBusinessContactsModel) => {
  deleteTarget.value = {
    type: 'contacts',
    idContacts: record.idContacts,
    idRoom: record.idRoom,
  };
  confirmVisible.value = true;
};

// 管理费收款操作列“删除”：记录待删除收款记录并打开二次确认 20261203 新增
const onDeleteAdminfeeRecord = (record: AdminfeeModel) => {
  deleteTarget.value = {
    type: 'adminfee',
    idAdminfee: record.idAdminfee,
    idRoom: record.idRoom,
  };
  confirmVisible.value = true;
};

// 确认删除：下葬记录按 idBuried、联系人按 idContacts、管理费收款按 idAdminfee 软删，
// 成功后停留本页刷新对应记录列表（连续删除无需重进）；管理费删除后后端按费用链重排剩余管理期 20260923 新增 20260924 修改 20261203 扩展管理费
const onConfirmDelete = async () => {
  if (!deleteTarget.value) {
    return;
  }
  const target = deleteTarget.value;
  deleteTarget.value = null;
  confirmVisible.value = false;
  try {
    if (target.type === 'contacts') {
      await deleteGravePlotBusiness({ idRoom: target.idRoom, type: 'contacts', idContacts: target.idContacts });
    } else if (target.type === 'adminfee') {
      await removeAdminfeeRecord(target.idRoom, target.idAdminfee);
      MessagePlugin.success(translate('operate.deleteSuccessPrompt'));
      return;
    } else {
      await deleteGravePlotBusiness({ idRoom: target.idRoom, type: 'buried', idBuried: target.idBuried });
    }
    MessagePlugin.success(translate('operate.deleteSuccessPrompt'));
    if (target.type === 'contacts') {
      await refreshContactsStay();
    } else {
      await refreshBuriedStay();
    }
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('operate.deleteFailedPrompt'));
  }
};

// 联系人选择页列定义：操作列逐行“选择”回填并返回（该墓位活动联系人列表数据 contactsRecords 由 useContactsForm 提供，与列表视图共用）
const contactsColumns: PrimaryTableCol[] = [
  { title: translate('pages.gravePlotBusiness.contacts'), colKey: 'contacts' },
  { title: translate('pages.gravePlotBusiness.contactsPhone'), colKey: 'contactsPhone', width: 140 },
  { title: translate('pages.gravePlotBusiness.contactsIDCard'), colKey: 'contactsIDCard', width: 180 },
  // 操作列宽 110 + 居中，与下葬/联系人记录列表、选择收款人页的操作列同宽同对齐 20261204 统一
  { title: translate('operate.operation'), colKey: 'op', width: 110, align: 'center' },
];

// 安葬者选择页列定义：安葬者/安葬者身份证号/下葬日期 + 操作列逐行“选择”回填（数据取该墓位活动下葬记录）
// 20261218 新增 20261218 修改
const deceasedSelectColumns: PrimaryTableCol[] = [
  { title: translate('pages.gravePlotBusiness.deceased'), colKey: 'deceased' },
  { title: translate('pages.gravePlotBusiness.deceasedIDCard'), colKey: 'deceasedIDCard', width: 200 },
  { title: translate('pages.gravePlotBusiness.burialDate'), colKey: 'burialDate' },
  { title: translate('operate.operation'), colKey: 'op', width: 110, align: 'center' },
];

// 打开联系人选择页：查该墓位活动联系人（自有接口），无记录提示且不跳转（同下葬页）
const handleOpenContactsSelect = async () => {
  const { idRoom } = formBusinessData.value;
  try {
    const { list } = await getGravePlotBusinessContacts(idRoom);
    if (!list || list.length === 0) {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.noContact'));
    }
    contactsRecords.value = list;
    controlPageShow('contactsSelect');
  } catch (e) {
    logError(e);
    // 失败必须让用户看见:此前只写控制台,界面表现为“点了没反应”(审查修复 20261021 P2),
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

// 选择联系人：回填联系人/电话/身份证号（contacts 表列 contactsPhone 映射表单 contactsphone），返回下葬表单
const onSelectContact = (row: GravePlotBusinessContactsModel) => {
  formBusinessData.value.contacts = row.contacts ?? '';
  formBusinessData.value.contactsphone = row.contactsPhone ?? '';
  formBusinessData.value.contactsIDCard = row.contactsIDCard ?? '';
  contactsRecords.value = [];
  controlPageShow('createModify');
};

// 关闭联系人选择页：返回下葬表单，不改动已填内容
const handleCloseContactsSelect = () => {
  contactsRecords.value = [];
  controlPageShow('createModify');
};

// ==================== 管理费形态：付款人联系人选择（同下葬形态，回填目标为收款表单三字段）20261203 新增 ====================
// 打开联系人选择页：查该墓位活动联系人（自有接口，与下葬形态共用 contactsRecords/contactsColumns），无记录提示且不跳转
const handleOpenAdminfeeContactsSelect = async () => {
  const { idRoom } = formAdminfeeData.value;
  try {
    const { list } = await getGravePlotBusinessContacts(idRoom);
    if (!list || list.length === 0) {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.noContact'));
    }
    contactsRecords.value = list;
    controlPageShow('adminfeeContactsSelect');
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

// 选择联系人：回填付款人/付款人电话/身份证号（contacts contactsPhone→payePrhone、contactsIDCard→payerIDCard），返回收款表单
const onSelectAdminfeeContact = (row: GravePlotBusinessContactsModel) => {
  formAdminfeeData.value.payer = row.contacts ?? '';
  formAdminfeeData.value.payePrhone = row.contactsPhone ?? '';
  formAdminfeeData.value.payerIDCard = row.contactsIDCard ?? '';
  contactsRecords.value = [];
  controlPageShow('createModify');
};

// 关闭付款人联系人选择页：返回收款表单，不改动已填内容
const handleCloseAdminfeeContactsSelect = () => {
  contactsRecords.value = [];
  controlPageShow('createModify');
};

// ==================== 销售形态：收款人操作员选择（交互同下葬形态联系人选择，回填目标为收款人姓名）20261204 新增 ====================
// 可选操作员列表（来自 /operator-query/select：本租户未删除、未停用的操作员姓名/电话/职务）
const operatorRecords = ref<OperatorSelectModel[]>([]);

// 打开收款人选择页：每次现场取列表（操作员增删改后无需刷新页面），无数据提示且不跳转
const handleOpenOperatorSelect = async () => {
  try {
    const { list } = await getOperatorSelectList();
    if (!list || list.length === 0) {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.noOperator'));
    }
    operatorRecords.value = list;
    controlPageShow('operatorSelect');
  } catch (e) {
    logError(e);
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

// 选择操作员：回填收款人姓名（仍可手改），返回开单表单；只改收款人，不动购墓人/电话/身份证号
const onSelectOperator = (row: OperatorSelectModel) => {
  formBusinessData.value.payee = row.name ?? '';
  operatorRecords.value = [];
  controlPageShow('createModify');
};

// 关闭收款人选择页：返回开单表单，不改动已填内容
const handleCloseOperatorSelect = () => {
  operatorRecords.value = [];
  controlPageShow('createModify');
};

// 下葬形态重置/新增（onResetBuried/handleClickBuriedAdd）随下葬导航逻辑拆至 useBuriedForm 20261022 巨石拆分

// ==================== 安葬证设置（数据表 burial_cert，参照墓位销售方式读写）20260927 新增 ====================
// 表单数据、进入视图（查记录回填 + 关联业务默认值）、提交后停留刷新与保存逻辑
// 拆至页面局部模块 useCertificateForm，本页仅保留模板绑定与关闭时的表单重置 20261019 拆分
const { formCertData, openCertificateView, saveCertificate } = useCertificateForm({
  formRoomData,
  buriedEditMode,
});
// 将安葬证表单数据 Ref 提供给拆出的 CertificateFormView 子组件（inject 共享，子组件按字段 v-model 编辑即写回同一对象）20261020 P2 S2 拆分
provide(certificateFormDataKey, formCertData);

// ==================== 安葬证设置：安葬者A-D选择（数据为该墓位活动下葬记录，回填目标为对应安葬者姓名）20261218 新增 20261218 修改 ====================
// 「选择」按钮点击时上抛目标字段（deceasedA-D），存入 certSelectTarget 供选中回填使用
type CertDeceasedField = 'deceasedA' | 'deceasedB' | 'deceasedC' | 'deceasedD';
const certSelectTarget = ref<CertDeceasedField>('deceasedA');
// 安葬者选择页下葬记录列表（与下葬形态列表数据同口径，仅选择页使用）20261218 新增
const certDeceasedRecords = ref<GravePlotBusinessModel[]>([]);

// 打开安葬者选择页：查该墓位活动下葬记录（getGravePlotBusinessByRoom + buried），无记录提示且不跳转
const handleOpenCertDeceasedSelect = async (field: CertDeceasedField) => {
  certSelectTarget.value = field;
  const { idRoom } = formCertData.value;
  try {
    const { list } = await getGravePlotBusinessByRoom(idRoom, 'buried');
    if (!list || list.length === 0) {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.noBuriedRecord'));
    }
    certDeceasedRecords.value = list;
    controlPageShow('certDeceasedSelect');
  } catch (e) {
    logError(e);
    // 失败必须让用户看见：只写控制台会让界面表现为“点了没反应”（口径同下葬形态联系人选择）
    MessagePlugin.error(extractServerError(e) || translate('operate.listLoadFailedPrompt'));
  }
};

// 选择安葬者：仅回填对应安葬者姓名（安葬证表单无安葬者电话/身份证字段），返回安葬证设置视图
const onSelectCertDeceased = (row: GravePlotBusinessModel) => {
  formCertData.value[certSelectTarget.value] = row.deceased ?? '';
  certDeceasedRecords.value = [];
  controlPageShow('createModify');
};

// 关闭安葬者选择页：返回安葬证设置视图，不改动已填内容
const handleCloseCertDeceasedSelect = () => {
  certDeceasedRecords.value = [];
  controlPageShow('createModify');
};

// 下葬形态记录列表与三视图导航（回填/新增/取消/停留刷新）拆至页面局部模块 useBuriedForm，本页仅保留模板绑定与共享提交 20261022 巨石拆分
// fillBusinessForm/resetBusinessForm/getRoomData 为页面共享逻辑经 deps 注入；buriedRecords 列表数据仍由 fillBusinessForm(…,'buried') 写入同一 ref
const {
  buriedRecords,
  fillBuriedFormRecord,
  onModifyBuriedRecord,
  onCancelBuried,
  handleClickBuriedAdd,
  refreshBuriedStay,
} = useBuriedForm({ formRoomData, formBusinessData, buriedEditMode, getRoomData, fillBusinessForm, resetBusinessForm });

// 下葬形态取消回列表（onCancelBuried）随下葬导航逻辑拆至 useBuriedForm 20261022 巨石拆分

// ==================== 新建：票据打印 ====================
// 经办人显示当前登录操作员姓名，开单保存时后端同样自动写入（userStore 已前移至表单区声明）20260921 新增

// 销售新建只读门控：新建销售（无销售记录 idBusiness=0）但当前账号无 sale.create 动作时，
// 整表只读并隐藏提交区，避免仅具 modify 的账号进入新增页后仍可提交（后端 insert 会 403）20261023 新增,
const saleCreateReadOnly = computed(
  () => formMode.value === 'sale' && formBusinessData.value.idBusiness === 0 && !canGrave('sale', 'create'),
);
// 销售修改只读门控：修改已有销售（idBusiness!==0）但当前账号无 sale.modify 动作时，
// 整表只读并隐藏确认提交，避免仅具 create 的账号借修改页越权提交（后端 update 会 403）20261023 新增,
const saleModifyReadOnly = computed(
  () => formMode.value === 'sale' && formBusinessData.value.idBusiness !== 0 && !canGrave('sale', 'modify'),
);
// 预定新建只读门控：新建预定（无活动预定 idBusiness=0）但当前账号无 reserve.create 时，
// 整表只读并隐藏确认提交（旧独立预定页下线后由本页承接同一权限口径）20261023 新增,
const reserveCreateReadOnly = computed(
  () => formMode.value === 'reserve' && formBusinessData.value.idBusiness === 0 && !canGrave('reserve', 'create'),
);
// 预定修改只读门控：修改已有预定（idBusiness!==0）但无 reserve.modify 时整表只读，
// 仅保留删除（若具 reserve.delete）与返回入口 20261023 新增,
const reserveModifyReadOnly = computed(
  () => formMode.value === 'reserve' && formBusinessData.value.idBusiness !== 0 && !canGrave('reserve', 'modify'),
);
// 安葬证设置提交门控：安葬证只有 modify 一个动作（权限页不提供新建），无该动作时隐藏“确认提交”；
// 入口已按 certificate.modify 门控，此处再兜底拦住直接渲染到表单的越权写 20261023 新增,
const certificateSubmitHidden = computed(
  () => formMode.value === 'buried' && buriedEditMode.value === 'certificate' && !canGrave('certificate', 'modify'),
);
// 管理费详情只读门控：收款记录详情视图（点操作列“详情”进入）与修改页共用同一套字段，
// 仅按该判定把整表置为只读并隐藏“确认提交”，返回与票据打印不受影响 20261217 新增
const adminfeeDetailReadOnly = computed(() => formMode.value === 'adminfee' && adminfeeEditMode.value === 'detail');

// 打印票据：校验付款人与金额后，点击手势内同步打开空白新标签页（原系统页不动），
// 查询收据配制后把完整票据文档直接写入新标签页并唤起浏览器打印对话框，不经 SPA 页面加载无中间页闪现 20260922 修改
const printReceipt = async () => {
  const { realPriceString, payer } = formBusinessData.value;
  if (payer === undefined || payer.trim() === '') {
    return MessagePlugin.warning(translate('pages.gravePlotBusiness.payerPlaceholder'));
  }
  if (realPriceString === undefined || realPriceString === '') {
    return MessagePlugin.warning(translate('pages.gravePlotBusiness.realPricPlaceholder'));
  }
  // 收据配制查询为异步，开窗必须在 await 之前的点击手势内同步完成，否则会被浏览器拦截
  // （printHtmlInNewTab 拆为 openPrintTab + writeAndPrint，审查修复 20261020）
  const printWindow = openPrintTab();
  if (!printWindow) {
    return MessagePlugin.warning(translate('pages.gravePlotBusiness.printBlockedPrompt'));
  }
  const data: ReceiptData = {
    payer: String(payer).trim(),
    realPriceString: String(realPriceString),
    payee: String(formBusinessData.value.payee ?? '').trim(),
    // 票据编号后缀取编号（yyyyymm+编号）20260926 修改 20261003 墓位卡号改编号 serialNo；
    // 改取 formBusinessData.serialNo（编号输入框绑定值）：原取 formRoomData.serialNo 在新建销售提交后停留表单时
    // 仍是销售前旧值(未售墓位为空)致前缀后缺编号，而销售提交的编号落 sale/room 时前端只更新了业务表单值 20261012 修复
    serialNo: String(formBusinessData.value.serialNo ?? ''),
    // 票据编号前缀取业务创建日期，新建未保存时为空由工具回退当天日期 20260922 新增
    createDate: String(formBusinessData.value.createDate ?? ''),
    region: String(formRoomData.value.region ?? ''),
    park: String(formRoomData.value.park ?? ''),
    yNum: String(formRoomData.value.yNum ?? ''),
    xNum: String(formRoomData.value.xNum ?? ''),
    userName: String(userStore.userName ?? ''),
  };
  // 收据配制（标题前缀/地址/电话）：打印读取不属页面操作，失败回退空值不阻断打印 20260922 修改
  let config: ReceiptConfigData = { prefix: '', phone: '', address: '' };
  try {
    const { list } = await getReceiptConfigForPrint(data.region);
    const item = list?.[0];
    if (item) {
      config = { prefix: item.prefix ?? '', phone: item.phone ?? '', address: item.address ?? '' };
    }
  } catch (e) {
    logError(e);
  }
  // 把票据文档写入已打开的空白新标签页并唤起打印预览（流程抽至 utils/printWindow，
  // 隐藏 iframe 会让预览覆盖系统页，原系统页保持不变可随时切回）20260922 方案 20261019 收敛 20261020 改拆分调用
  writeAndPrint(printWindow, buildReceiptHtml(data, config));
};

// 安葬证套打开窗：点击手势内同步开新标签页写文档并唤起预览（套打A/B 复用），
// 仅保留被浏览器拦截时的本页提示 20260928 新增 20261019 收敛至 utils/printWindow
const openOverlayPrintWindow = (html: string) => {
  if (!printHtmlInNewTab(html)) {
    return MessagePlugin.warning(translate('pages.gravePlotBusiness.printBlockedPrompt'));
  }
  return undefined;
};

// 安葬证打印A（套打）：预印证书纸固定版式，按原 PB d_room_card_print 位置填字段——
// 经办人取当前登录用户（原 room_card.operate）、发证日期取当天（原 dateoperate，yyyy mm dd）、
// 编号取当前墓位 serialNo；打印模式单选（printCertType）当前两种模式内容一致，
// 合葬打印差异版式后续接入时在此分支处理 20260928 新增
// 20261217 调整：整页打印内容左移 1cm，并在经办人上方新增墓位位置（拆两行：区域 / 园区+位置编号）
const printBurialCertA = () => {
  // 墓位位置三段取值口径同管理费短信的 concat(room.region, room.park, room.xyNumber)，直连不加空格 20261217 新增
  // 拆两行打印：第一行只放区域名，第二行放园区+位置编号（区域名可达十余字，单行放不下）20261217 拆行
  // 第一行区域名按预印纸习惯补后缀（九泉山→九泉山公墓、龙凤坡→龙凤坡陵园，其余原样）20261217 补后缀
  const regionText = buildRegionPrintText(String(formRoomData.value.region ?? ''));
  const parkText = String(formRoomData.value.park ?? '').trim();
  const xyNumberText = String(formRoomData.value.xyNumber ?? '').trim();
  const data: RoomCardOverlayData = {
    operate: String(userStore.userName ?? '').trim(),
    // 原 PB editmask "yyyy  mm dd"：年月日空格分隔 20260928 新增
    dateoperate: dayjs().format('YYYY  MM DD'),
    serialNo: String(formRoomData.value.serialNo ?? '').trim(),
    region: regionText,
    parkPosition: `${parkText}${xyNumberText}`,
  };
  openOverlayPrintWindow(buildRoomCardOverlayHtml(data));
};

// 安葬证打印B（套打）：按原 PB d_room_card_printb 位置填字段——持证人/逝者关系/工作单位/住址/
// 安葬者A/安葬日期取当前安葬证表单，墓位位置取墓位信息拼装（园区名+排号/座号汉字）；
// 正常打印仅 PB 可见字段，合葬打印补安葬者B/C/D与合葬日期（PB 隐藏列）；
// 安葬/合葬日期空值或无效回退当天（原 PB editmask "yyyy  mm   dd"）20260928 新增
const printBurialCertB = () => {
  const azDate =
    formCertData.value.burialDate && dayjs(formCertData.value.burialDate).isValid()
      ? dayjs(formCertData.value.burialDate)
      : dayjs();
  const hzDate =
    formCertData.value.jointBurialDate && dayjs(formCertData.value.jointBurialDate).isValid()
      ? dayjs(formCertData.value.jointBurialDate)
      : dayjs();
  const data: RoomCardOverlayBData = {
    cardman: String(formCertData.value.certHolder ?? '').trim(),
    relation: String(formCertData.value.deceasedRelation ?? '').trim(),
    company: String(formCertData.value.workplace ?? '').trim(),
    address: String(formCertData.value.homeAddress ?? '').trim(),
    usernamea: String(formCertData.value.deceasedA ?? '').trim(),
    dateazrq: azDate.format('YYYY  MM   DD'),
    // 墓位位置行拆三段：园区名右对齐自适应；排号与序号分开传入，各自居中到安葬日期的
    // 月/日数字中心（对齐计算在工具样式内）；“排”“号”两字预印纸已印好，
    // 不再用全角空格占位 20260928 新增 20260928 修改 20261217 拆段居中对齐
    park: String(formRoomData.value.park ?? '').trim(),
    rowNumber: numToChinese(String(formRoomData.value.yNum ?? '')),
    seatNumber: numToChinese(String(formRoomData.value.xNum ?? '')),
    datehzrq: hzDate.format('YYYY  MM   DD'),
    usernameb: String(formCertData.value.deceasedB ?? '').trim(),
    usernamec: String(formCertData.value.deceasedC ?? '').trim(),
    usernamed: String(formCertData.value.deceasedD ?? '').trim(),
  };
  openOverlayPrintWindow(buildRoomCardOverlayBHtml(data, printCertType.value, formCertData.value.equalDivision));
};

// 成交价失焦时格式化为千分位 20260828 梳理,
const changeNumberFocus = (value: string, number: string) => {
  if (value === 'price') {
    let val = number.replace(/\D/g, '');
    val = parseInt(val, 10).toString();
    val = val.replace(/\d{1,3}(?=(\d{3})+(\.|$))/g, '$&,');
    formBusinessData.value.realPriceString = val;
  }
};

// 开单关闭：清空数据并回到列表 20260828 梳理,
// 下葬/联系人形态的记录表格与选择数据、安葬证设置表单、管理费收款表单随表单关闭一并清空，三视图回默认列表视图 20260923 新增 20260924 修改 20260927 修改 20261203 扩展管理费
const ClickCreateClose = () => {
  formRoomData.value = { ...INITIAL_ROOM_DATA };
  resetBusinessForm();
  formCertData.value = { ...INITIAL_CERT_DATA };
  buriedRecords.value = [];
  contactsRecords.value = [];
  buriedEditMode.value = 'list';
  contactsEditMode.value = 'list';
  adminfeeRecords.value = [];
  adminfeeEditMode.value = 'list';
  resetAdminfeeForm();
  controlPageShow('list');
};

// ==================== 提交业务登记（走 gravePlotBusiness 自有接口，按形态选表）20260923 修改 ====================
// 确认提交防重复：请求在途期间忽略后续点击（businessSubmitted 仅部分形态成功后置位，不覆盖在途窗口与各修改分支）20261004 新增
const { submitting, run } = useSubmitGuard();
const ClickSubmit = () => run(submitCore);
// 当前表单对应的功能键:business→contacts(联系人表),buried 证件视图→certificate,其余同 formMode(sale/reserve/buried/remark) 20261023 新增,
const currentFunctionKey = computed(() => {
  if (formMode.value === 'buried') {
    return buriedEditMode.value === 'certificate' ? 'certificate' : 'buried';
  }
  if (formMode.value === 'business') {
    return 'contacts';
  }
  return formMode.value;
});
// 提交按钮兵底门控:当前功能既不具 create 也不具 modify(remark 只看 modify)时置灰。
// 因功能入口已要求 create||modify 才可进入,本判定不会误锁已能进入的合法操作,仅封住直接渲染到表单的越权写 20261023 新增,
const canSubmitCurrentForm = computed(() => {
  // 新建/修改销售、新建/修改预定无对应动作时已整表只读并隐藏确认提交，此处再兜底拦住任何程序化触发 20261023 调整,
  if (
    saleCreateReadOnly.value ||
    saleModifyReadOnly.value ||
    reserveCreateReadOnly.value ||
    reserveModifyReadOnly.value ||
    adminfeeDetailReadOnly.value
  ) {
    return false;
  }
  const fn = currentFunctionKey.value;
  if (fn === 'remark' || fn === 'certificate') {
    // 备注/安葬证只有 modify 一个动作（模板不再提供 create），按 modify 单动作判定 20261023 调整,
    return canGrave(fn, 'modify');
  }
  return canGrave(fn, 'create') || canGrave(fn, 'modify');
});
// 购墓人/付款人电话仅允许数字、最长 11 位：输入时过滤非数字字符并截断 20261017 新增
const onPayerPhoneChange = (value: string | number) => {
  formBusinessData.value.payerPhone = String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, 11);
};
// 联系人电话数字过滤（onContactsPhoneChange）随联系人逻辑拆至 useContactsForm 20261022 巨石拆分
const submitCore = async () => {
  const {
    realPriceString,
    payer,
    payerPhone,
    reservationExpireDate,
    remark,
    idRoom,
    idBusiness,
    payerIDCard,
    payee,
    serialNo,
    deceased,
    deathDate,
    burialDate,
    deceasedIDCard,
    deceasedRelation,
    contacts,
    contactsphone,
    contactsIDCard,
    // 销售日期（字段 createDate）：销售形态可人工录入并随单提交（其余形态后端忽略）20261212 新增
    createDate,
  } = formBusinessData.value;

  // 管理费形态新增/修改视图：确认按钮保存收款记录（adminfee 表，校验与读写/票据见 useAdminfeeForm），
  // 成功后停留本视图并刷新记录列表（点“取消”回列表可见新记录）20261203 迁入
  if (formMode.value === 'adminfee') {
    await saveAdminfee();
    return;
  }

  // 联系人形态新增/修改视图：确认按钮保存联系人记录（contacts 表，校验与读写见 useContactsForm），
  // 成功后停留本页刷新联系人列表 20260924 新增 20261022 逻辑拆出
  if (formMode.value === 'business' && contactsEditMode.value !== 'list') {
    await saveContacts();
    return;
  }

  // 安葬证设置视图：确认按钮保存安葬证设置记录（burial_cert 表，校验与读写见 useCertificateForm），
  // 成功后停留本视图刷新回填 20260927 新增 20261019 逻辑拆出
  if (formMode.value === 'buried' && buriedEditMode.value === 'certificate') {
    await saveCertificate();
    return;
  }

  // 墓位备注形态：确认按钮直接保存 room.remark（type=remark 后端更新 room 表），
  // 成功后刷新卡片列表并直接返回（同预定形态无票据环节），卡片备注随之更新 20261002 新增
  if (formMode.value === 'remark') {
    try {
      await updateGravePlotBusiness({
        idRoom: formRemarkData.value.idRoom,
        remark: formRemarkData.value.remark.trim(),
        type: 'remark',
      });
      MessagePlugin.success(translate('operate.modifySuccessPrompt'));
      await getRoomData();
      ClickCreateClose();
    } catch (e) {
      logError(e);
      MessagePlugin.error(translate('operate.modifyFailedPrompt'));
    }
    return;
  }

  // 预定形态仅联系人必填（同墓位预定页）；下葬形态安葬者/下葬日期必填（同下葬页），均无金额字段、金额默认 0 20260923 修改
  const isReserveMode = formMode.value === 'reserve';
  const isBuriedMode = formMode.value === 'buried';
  const skipPrice = isReserveMode || isBuriedMode;
  let realPrice = 0;
  if (!skipPrice) {
    if (realPriceString === undefined || realPriceString === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.realPricPlaceholder'));
    }
    realPrice = Number(realPriceString.replace(/,/g, ''));
    // 实收金额允许为 0（如赠送/全额减免），仅拦截负数与非数字 20260924 修改
    if (Number.isNaN(realPrice) || realPrice < 0) {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.realPricPlaceholder'));
    }
  }
  if (isBuriedMode) {
    if (deceased === undefined || deceased.trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.deceasedRequiredPlaceholder'));
    }
    // 下葬形态死亡日期必填（新建/修改同此分支），未选提交时提示 20261020 新增，
    // 销售形态的死亡日期已改为非必填，本校验仅约束下葬形态 20261129 修改
    if (deathDate === undefined || String(deathDate).trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.deathDateRequiredPlaceholder'));
    }
    if (burialDate === undefined || burialDate === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.burialDateRequiredPlaceholder'));
    }
  } else if (payer === undefined || payer.trim() === '') {
    return MessagePlugin.warning(
      isReserveMode
        ? translate('pages.gravePlotBusiness.liaisonPlaceholder')
        : translate('pages.gravePlotBusiness.buyerPlaceholder'),
    );
  }
  if (!isReserveMode && !isBuriedMode && (payerPhone === undefined || payerPhone.trim() === '')) {
    return MessagePlugin.warning(translate('pages.gravePlotBusiness.buyerPhonePlaceholder'));
  }
  // 销售/收款形态购墓人电话必须为 11 位数字（空值已在上方拦截），不足 11 位提交时提示 20261017 新增
  if (!isReserveMode && !isBuriedMode && !/^\d{11}$/.test(payerPhone.trim())) {
    return MessagePlugin.warning(translate('pages.gravePlotBusiness.buyerPhoneLengthPlaceholder'));
  }
  // 预定形态：联系人电话必填且为 11 位数字；预定限期必填且限定在今天 ~ 今天+10 天（口径同原独立预定页）
  // 20261023 新增 20261130 补下限,
  if (isReserveMode) {
    if (payerPhone === undefined || payerPhone.trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.liaisonPhoneRequiredPlaceholder'));
    }
    if (!/^\d{11}$/.test(payerPhone.trim())) {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.liaisonPhoneLengthPlaceholder'));
    }
    if (reservationExpireDate === undefined || String(reservationExpireDate).trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.reservationExpireDateRequiredPlaceholder'));
    }
    // 预定限期可选范围：今天 ~ 今天+10 天（两侧都含，按日比较），超出任一侧都拒绝并提示实际可填区间
    // 20261023 新增（仅上限）20261130 补下限,
    const expireDay = dayjs(String(reservationExpireDate).trim());
    const today = dayjs();
    const latestDay = today.add(10, 'day');
    if (expireDay.isBefore(today, 'day') || expireDay.isAfter(latestDay, 'day')) {
      return MessagePlugin.warning(
        t('pages.gravePlotBusiness.reservationExpireDateLimitPlaceholder', {
          start: today.format('YYYY-MM-DD'),
          end: latestDay.format('YYYY-MM-DD'),
        }),
      );
    }
  }
  // 销售形态额外必填：编号、购墓人身份证号、安葬者（购墓人/购墓人电话已在上方校验），
  // 确认提交时逐项判断未填写则给出提示 20261003 新增 20261005 编号改为必填
  if (formMode.value === 'sale') {
    if (serialNo === undefined || serialNo.trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.serialNoRequiredPlaceholder'));
    }
    if (payerIDCard === undefined || payerIDCard.trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.buyerIDCardPlaceholder'));
    }
    // 销售形态购墓人身份证号必须为 18 位（前 17 位数字 + 末位数字或 X，空值已在上方拦截），不足 18 位提交时提示 20261017 新增
    if (!/^\d{17}[\dx]$/i.test(payerIDCard.trim())) {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.buyerIDCardLengthPlaceholder'));
    }
    // 销售日期必填（控件不给清空、新建默认当天）：历史无值记录回填为空时必须补选后才能提交 20261212 新增
    if (createDate === undefined || String(createDate).trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.createDateRequiredPlaceholder'));
    }
    if (deceased === undefined || deceased.trim() === '') {
      return MessagePlugin.warning(translate('pages.gravePlotBusiness.deceasedRequiredPlaceholder'));
    }
    // 销售形态死亡日期不再必填（未选提交空串，后端归一为 null）20261017 新增 20261129 改为非必填
  }

  const payload: BusinessSubmitData = {
    idBusiness,
    idRoom,
    realPrice,
    payer: payer.trim(),
    payerPhone: payerPhone.trim(),
    // 预定限期（仅预定形态有意义）随开单提交保存到 reserve.reservationExpireDate 20261023 新增,
    reservationExpireDate: String(reservationExpireDate ?? '').trim(),
    remark,
    // 付款人扩展字段随开单提交保存 20260901 新增,
    payerIDCard: payerIDCard.trim(),
    // 收款人与编号随开单提交保存 20260918 新增,
    payee: payee.trim(),
    serialNo: serialNo.trim(),
    // 销售日期（字段 createDate）：销售形态提交人工录入值（新建默认当天），未选时传空串由后端回退服务端当前时间 20261212 新增,
    createDate: String(createDate ?? '').trim(),
    // 安葬者三字段：销售形态随提交同步 buried 表；下葬形态直接写入 buried 表 20260923 修改,
    deceased: deceased.trim(),
    // 死亡日期：销售形态随开单同步 buried.deathDate（可空，未选为空串→后端归一 null）20261011 新增,
    deathDate,
    burialDate,
    deceasedIDCard: deceasedIDCard.trim(),
    // 逝者关系：销售形态随提交保存到 buried.deceasedRelation 20260924 新增,
    deceasedRelation: deceasedRelation.trim(),
    // 联系人三字段：下葬形态直接写入 buried 表（后端其他形态清理）20260923 新增,
    contacts: contacts.trim(),
    contactsphone: contactsphone.trim(),
    contactsIDCard: contactsIDCard.trim(),
    // 业务形态标识：销售落 sale 表、预定落 reserve 表、下葬落 buried 表，后端据此选表与联动 20260923 修改
    type:
      formMode.value === 'sale' || formMode.value === 'reserve' || formMode.value === 'buried'
        ? formMode.value
        : undefined,
  };

  // 预定/下葬形态提交成功直接返回列表（无票据打印环节），卡片信息随列表刷新更新 20260923 修改
  const backToList = isReserveMode || isBuriedMode;

  if (idBusiness === 0) {
    try {
      await insertGravePlotBusiness(payload);
      MessagePlugin.success(translate('operate.createdSuccessPrompt'));
      // 下葬形态连续新增：停留本页刷新记录列表（点“返回”才回列表页）；预定形态直接返回列表 20260924 修改
      if (isBuriedMode) {
        await refreshBuriedStay();
        return;
      }
      await getRoomData();
      if (backToList) {
        ClickCreateClose();
        return;
      }
      // 新建提交成功不返回列表，留在表单页以便打印票据，确认按钮置灰防重复提交 20260922 修改
      businessSubmitted.value = true;
    } catch (e) {
      logError(e);
      // 优先回显后端具体拒绝原因（如“编号重复”），无则回退通用创建失败文案 20261012 新增
      MessagePlugin.error(extractServerError(e) || translate('operate.createdFailedPrompt'));
    }
  } else {
    // 修改：idBusiness 非0 走更新接口；提交成功不返回，留在表单页可继续调整或打印票据；
    // 预定形态提交成功直接返回列表；下葬形态停留本页刷新记录列表 20260923 修改 20260924 修改
    try {
      await updateGravePlotBusiness(payload);
      MessagePlugin.success(translate('operate.modifySuccessPrompt'));
      if (isBuriedMode) {
        await refreshBuriedStay();
        return;
      }
      await getRoomData();
      if (backToList) {
        ClickCreateClose();
      }
    } catch (e) {
      logError(e);
      // 优先回显后端具体拒绝原因（如“编号重复”），无则回退通用修改失败文案 20261012 新增
      MessagePlugin.error(extractServerError(e) || translate('operate.modifyFailedPrompt'));
    }
  }
};

// ==================== 销售形态：销售删除（原“取消销售”，平台管理员作废销售，二次确认弹窗）20261008 新增 20261023 改名 ====================
const deleteSaleConfirmVisible = ref(false);
// 确认文案：拼接当前墓位园区/排/号 + 删除后果描述（同删除二次确认样式）
const deleteSaleConfirmBody = computed(
  () =>
    `${translate('operate.deleteDataAPrompt')}${formRoomData.value.park}${formRoomData.value.yNum}${translate(
      'operate.row',
    )}${formRoomData.value.xNum}${translate('pages.gravePlotBusiness.cancelSaleConfirm')}`,
);
// 点击“删除”（销售删除）：打开二次确认
const onClickDeleteSale = () => {
  deleteSaleConfirmVisible.value = true;
};
const onDeleteSaleConfirmCancel = () => {
  deleteSaleConfirmVisible.value = false;
};
// 确认销售删除：后端单事务软删关联业务表并回置墓位；复用提交守卫 run 防在途重复点击，成功后刷新列表并返回
const onConfirmDeleteSale = () =>
  run(async () => {
    const { idRoom } = formBusinessData.value;
    deleteSaleConfirmVisible.value = false;
    try {
      await cancelGravePlotBusinessSale(idRoom);
      MessagePlugin.success(translate('operate.deleteSuccessPrompt'));
      await getRoomData();
      ClickCreateClose();
    } catch (e) {
      logError(e);
      // 失败必须让用户看见:此前只写控制台,界面表现为“点了没反应”(审查修复 20261021 P2),
      MessagePlugin.error(extractServerError(e) || translate('operate.deleteFailedPrompt'));
    }
  });

// ==================== 预定形态：预定删除（软删活动预定，二次确认弹窗）20261023 新增 ====================
const deleteReserveConfirmVisible = ref(false);
// 确认文案：拼接当前墓位园区/排/号 + 删除后果描述（样式同销售删除）
const deleteReserveConfirmBody = computed(
  () =>
    `${translate('operate.deleteDataAPrompt')}${formRoomData.value.park}${formRoomData.value.yNum}${translate(
      'operate.row',
    )}${formRoomData.value.xNum}${translate('pages.gravePlotBusiness.deleteReserveInfoPrompt')}`,
);
// 点击“删除”（预定删除）：打开二次确认
const onClickDeleteReserve = () => {
  deleteReserveConfirmVisible.value = true;
};
const onDeleteReserveConfirmCancel = () => {
  deleteReserveConfirmVisible.value = false;
};
// 确认预定删除：后端单事务软删活动预定、回置未预定并清空限期副本；复用提交守卫 run 防在途重复点击，成功后刷新列表并返回
const onConfirmDeleteReserve = () =>
  run(async () => {
    const { idRoom } = formBusinessData.value;
    deleteReserveConfirmVisible.value = false;
    try {
      await deleteGravePlotBusiness({ idRoom, type: 'reserve' });
      MessagePlugin.success(translate('operate.deleteSuccessPrompt'));
      await getRoomData();
      ClickCreateClose();
    } catch (e) {
      logError(e);
      MessagePlugin.error(extractServerError(e) || translate('operate.deleteFailedPrompt'));
    }
  });
</script>
<style lang="less" scoped>
@import './index.less';
</style>
