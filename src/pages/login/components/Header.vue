<template>
  <header class="login-header">
    <span class="brand">
      <grid-view-icon class="brand__icon" />
      <span class="brand__text">{{ t('pages.login.brandText') }}</span>
    </span>
  </header>
</template>
<script setup lang="ts">
import { GridViewIcon } from 'tdesign-icons-vue-next';

import { t } from '@/locales';
</script>
<style lang="less" scoped>
.login-header {
  padding: 0 var(--td-comp-paddingLR-xl);
  display: flex;
  justify-content: space-between;
  align-items: center;
  backdrop-filter: blur(10px);
  color: var(--td-text-color-primary);
  height: var(--td-comp-size-xxxl);

  .brand {
    display: flex;
    gap: 8px;
    align-items: center;

    &__icon {
      font-size: 26px;
      color: var(--td-brand-color);
    }

    &__text {
      font-size: 16px;
      font-weight: 600;
      color: var(--td-text-color-primary);
    }
  }
}
</style>
