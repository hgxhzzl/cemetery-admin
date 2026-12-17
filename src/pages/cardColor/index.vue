<template>
  <div v-if="isFormShow">
    <t-form class="base-form" label-align="top" :label-width="120" required-mark-position="right" @submit="onSubmit">
      <div class="form-basic-container">
        <div class="form-basic-item">
          <div class="form-basic-container-title">{{ $t('pages.cardColor.title') }}</div>
          <div class="card-color-tip">{{ $t('pages.cardColor.tip') }}</div>

          <!-- 五态各一行：着色勾选 + 外框色值输入 + 外框矩形 + 底色矩形（底色与外框同色，只读展示）
               20261011 新增 20261204 改为只填外框色：暗色主题卡底与亮色主题边框都以它为准，避免只调底色在暗色下不生效的误解
               20261217 修改：亮色主题底色不再淡化，与外框取同一值 -->
          <t-form-item
            v-for="row in formRows"
            :key="row.state"
            :label="$t(`pages.cardColor.${row.state}`)"
            :name="row.state"
          >
            <div class="card-color-row">
              <t-checkbox v-model="row.isEnabled" :disabled="!canSetting">
                {{ $t('pages.cardColor.enable') }}
              </t-checkbox>
              <t-input
                v-model="row.border"
                :disabled="!canSetting || !row.isEnabled"
                :maxcharacter="7"
                :style="{ width: '140px' }"
                :placeholder="$t('pages.cardColor.colorPlaceholder')"
                @change="syncColor(row)"
              />
              <span class="card-color-caption">{{ $t('pages.cardColor.border') }}</span>
              <span class="card-color-swatch" :style="{ backgroundColor: row.border }"></span>
              <span class="card-color-caption">{{ $t('pages.cardColor.background') }}</span>
              <span class="card-color-swatch" :style="backgroundSwatchStyle(row)"></span>
            </div>
          </t-form-item>

          <!-- 预览：按当前编辑值直接画出四态卡面，未勾选着色的态回落白底细灰框 20261011 新增 -->
          <div class="card-color-preview">
            <div
              v-for="row in formRows"
              :key="`preview-${row.state}`"
              class="card-color-sample"
              :style="sampleStyle(row)"
            >
              {{ $t(`pages.cardColor.${row.state}`) }}
            </div>
          </div>
        </div>
      </div>

      <div class="form-submit-container">
        <div class="form-submit-sub">
          <div class="form-submit-left">
            <!-- 无“设置提交”权限时整页只读:着色/色值不可编辑,保存与重置一并隐藏 20261023 新增, -->
            <t-button
              v-if="canSetting"
              theme="primary"
              class="form-submit-confirm"
              type="submit"
              :disabled="submitting"
            >
              {{ $t('pages.cardColor.submit') }}
            </t-button>
            <!-- 重新载入：丢弃未提交的修改并回到库中当前配置 20261011 新增 -->
            <t-button v-if="canSetting" theme="default" variant="base" class="form-submit-cancel" @click="loadData">
              {{ $t('operate.reset') }}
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

import { getCardColor, saveCardColor } from '@/api/cardColor';
import type { CardColorConfig, CardColorState } from '@/api/model/cardColorModel';
import { hasFunctionPower, useSubmitGuard } from '@/hooks';
import { translate } from '@/locales';
import { useSettingStore } from '@/store';
import {
  CARD_COLOR_STATES,
  darkCardBgCss,
  deriveBgColor,
  getReadableTextColor,
  isHexColor,
  normalizeCardColors,
  reloadCardColors,
} from '@/utils/cardTheme';
import { logError } from '@/utils/logger';

defineOptions({
  name: 'CardColor',
});

// 保存按钮按“功能×动作”白名单判权(单功能菜单功能键=菜单名),powerConfig=NULL 的存量操作员回退放行 20261023 补全,
// 动作键用 setting(对应“设置提交”按钮),不再复用通用的 modify 20261023 调整,
const canCardColor = (action: string) => hasFunctionPower('cardColor', 'cardColor', action);
// 无“设置提交”权限时整页只读:着色勾选/色值输入不可编辑,保存与重置按钮隐藏;
// 服务端 /cardColor-save/color 同样按 setting 拦截,前端只读只为避免无效操作 20261023 新增,
const canSetting = computed(() => canCardColor('setting'));

// 页面行模型：状态 key 与四态字段一起铺开，便于 v-for 渲染 20261011 新增
interface CardColorRow {
  state: CardColorState;
  color: string;
  border: string;
  isEnabled: boolean;
}

const isFormShow = ref(false);
const formRows = ref<CardColorRow[]>([]);

onMounted(async () => {
  await loadData();
  setTimeout(() => {
    isFormShow.value = true;
  }, 280);
});

// 载入库中配置：无配置行/解析失败均回落到默认配色（与卡片未覆盖时的 CSS 默认值一致） 20261011 新增
const loadData = async () => {
  let config: CardColorConfig;
  try {
    const { list } = await getCardColor();
    const raw = list && list.length > 0 ? JSON.parse(list[0].configJson || '{}') : null;
    config = normalizeCardColors(raw);
  } catch (e) {
    logError(e);
    config = normalizeCardColors(null);
  }
  formRows.value = CARD_COLOR_STATES.map((state) => {
    const item = config[state];
    // 存量库值里的底色还是旧的淡化口径，载入时按现行「底色 = 外框同色」重算，
    // 避免页面展示的底色与实际生效的底色不一致 20261217 新增
    return { state, ...item, color: deriveBgColor(item.border) };
  });
};

// 外框色变化时底色取同一值（旧口径是按固定比例向白色淡化，20261217 起取消）：
// 唯一输入项（外框色）同时决定亮色主题的同色底与暗色主题的深底 20261217 修改
const syncColor = (row: CardColorRow) => {
  row.color = deriveBgColor(row.border);
};

// 当前系统明/暗背景（mode='auto' 时看系统偏好）：配置页的底色展示需与列表卡片同源
// （明色=与外框同色，暗色=外框色混入深色容器的深底）20261204 新增 20261217 修改,
const settingStore = useSettingStore();
const isDarkMode = computed(() => settingStore.displayMode === 'dark');

// “底色”色块的即时展示：暗色主题与列表卡片用同一条 color-mix（见 darkCardBgCss），
// 不再固定显示为亮色浅底，避免用户以为暗色下卡底仍是浅色 20261204 调整
const backgroundSwatchStyle = (row: CardColorRow) => ({
  backgroundColor: isDarkMode.value ? darkCardBgCss(row.border) : row.color,
});

// 预览样卡样式：与提交后卡片实际取色一致（未着色态回默认底/框） 20261011 新增 20261204 随明/暗背景切换
const sampleStyle = (row: CardColorRow) => {
  if (!row.isEnabled) {
    return {
      backgroundColor: 'var(--td-bg-color-container)',
      borderColor: 'var(--td-border-level-1-color)',
      color: 'var(--td-text-color-secondary)',
    };
  }
  return {
    // 暗色主题展示与列表同源的深底（外框色 18% 混入深色容器），文字用白字；
    // 亮色主题是外框同色底（可能是饱和深底），文字按底色亮度取深字/白字 20261204 调整 20261217 修改
    backgroundColor: isDarkMode.value ? darkCardBgCss(row.border) : row.color,
    borderColor: row.border,
    color: isDarkMode.value ? '#FFFFFF' : getReadableTextColor(row.color),
  };
};

// 确认提交防重复：沿用收据配制页的 useSubmitGuard，双击/回车不会并发发出两次写接口 20261011 新增
const { submitting, run } = useSubmitGuard();
// 只读态下即使回车触发 form submit 也直接忽略(服务端有 functionPower 守卫,前端不发注定 403 的请求)20261023 新增,
const onSubmit = () => {
  if (!canSetting.value) {
    return;
  }
  run(submitCore);
};
const submitCore = async () => {
  // 外框色是用户输入项，底色是它派生出来的，两项都校验：底色派生函数对非法值原样返回，不会自己收敛
  const invalid = formRows.value.find((row) => row.isEnabled && (!isHexColor(row.border) || !isHexColor(row.color)));
  if (invalid) {
    return MessagePlugin.warning(translate('pages.cardColor.invalidColor'));
  }

  const config = {} as CardColorConfig;
  formRows.value.forEach((row) => {
    config[row.state] = {
      color: row.color.toUpperCase(),
      border: row.border.toUpperCase(),
      isEnabled: row.isEnabled,
    };
  });

  try {
    await saveCardColor(config);
    // 保存成功即重新拉取并注入变量，业务页无需刷新即可看到新色 20261011 新增,
    await reloadCardColors();
    MessagePlugin.success(translate('operate.modifySuccessPrompt'));
    await loadData();
  } catch (e) {
    logError(e);
    MessagePlugin.error(translate('operate.modifyFailedPrompt'));
  }
};
</script>
<style lang="less" scoped>
@import './index.less';
</style>
