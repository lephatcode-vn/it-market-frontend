<script setup>
import { NAV } from './nav.js';

defineProps({ current: { type: String, default: '' } });
</script>

<template>
  <nav class="mtab" aria-label="Điều hướng (di động)">
    <RouterLink
      v-for="n in NAV"
      :key="n.key"
      :to="n.to"
      :aria-current="n.key === current ? 'page' : null"
      ><svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        v-html="n.icon"
      ></svg
      >{{ n.label }}</RouterLink
    >
  </nav>
</template>
