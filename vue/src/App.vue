<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useHead } from '@unhead/vue';
import SiteHeader from './components/SiteHeader.vue';
import SiteFooter from './components/SiteFooter.vue';
import TabBar from './components/TabBar.vue';
import ToastRegion from './components/ToastRegion.vue';
import { toast } from './composables/useToast.js';
import { useTheme } from './composables/useTheme.js';
import { initSpatialNav } from './shared/lib/spatial-nav.js';

const route = useRoute();
const layout = computed(() => route.meta.layout || {});
useTheme();
useHead({
  htmlAttrs: { lang: 'vi' },
  meta: [
    {
      name: 'viewport',
      content: 'width=device-width, initial-scale=1, viewport-fit=cover',
      key: 'viewport',
    },
  ],
});

function onClick(e) {
  const demo = e.target.closest?.('[data-demo]');
  if (!demo) return;
  e.preventDefault();
  toast({
    kind: 'info',
    title: 'Dữ liệu minh họa',
    text: demo.dataset.demo || 'Tin tuyển dụng trong ITMarket là dữ liệu tạo sinh.',
  });
}
const onOffline = () =>
  toast({
    kind: 'warn',
    title: 'Mất kết nối mạng',
    text: 'Dữ liệu đang hiển thị là bản đã tải trước đó',
  });
const onOnline = () => toast({ kind: 'ok', title: 'Đã kết nối lại' });

let stopNav = null;

onMounted(() => {
  stopNav = initSpatialNav();
  document.addEventListener('click', onClick);
  window.addEventListener('offline', onOffline);
  window.addEventListener('online', onOnline);
});
onBeforeUnmount(() => {
  stopNav?.();
  document.removeEventListener('click', onClick);
  window.removeEventListener('offline', onOffline);
  window.removeEventListener('online', onOnline);
});
</script>

<template>
  <SiteHeader
    v-if="!layout.noHeader"
    :current="layout.nav || ''"
    :wide="layout.wide !== false"
    :cta="!!layout.cta"
    :glow="!!layout.glow"
    :mark="layout.mark || ''"
  />
  <RouterView />
  <SiteFooter v-if="layout.footer" />
  <TabBar v-if="!layout.noTabs" :current="layout.nav || ''" />
  <ToastRegion />
</template>
