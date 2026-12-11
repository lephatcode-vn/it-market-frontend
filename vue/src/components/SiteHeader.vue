<script setup>
import ThemeToggle from './ThemeToggle.vue';
import { NAV } from './nav.js';

defineProps({
  current: { type: String, default: '' },
  wide: { type: Boolean, default: true },
  cta: { type: Boolean, default: false },
  glow: { type: Boolean, default: false },
  mark: { type: String, default: '' },
});
</script>

<template>
  <a class="skip-link" href="#main">Bỏ qua điều hướng</a>
  <header class="site-header wrap" :class="{ 'wrap--wide': wide }">
    <RouterLink class="brand" to="/"
      ><span class="brand__logo" :class="{ 'brand__logo--glow': glow }" aria-hidden="true">IT</span
      ><span class="brand__name">ITMarket</span></RouterLink
    >
    <nav class="main-nav" aria-label="Điều hướng chính">
      <RouterLink
        v-for="n in NAV"
        :key="n.key"
        :to="n.to"
        :aria-current="n.key === current ? 'page' : null"
        >{{ n.label }}</RouterLink
      >
    </nav>
    <span v-if="mark" class="header-mark dot-text" aria-hidden="true">{{ mark }}</span>
    <div class="header-actions">
      <ThemeToggle />
      <RouterLink v-if="cta" class="btn-pill pbtn hide-sm" to="/viec-lam">Tìm việc</RouterLink>
    </div>
  </header>
</template>
