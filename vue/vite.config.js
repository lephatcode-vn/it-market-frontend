import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  build: {
    cssCodeSplit: true,
    assetsInlineLimit: 0,
  },
  ssgOptions: {
    dirStyle: 'flat',
    formatting: 'none',
    script: 'async',
    beastiesOptions: { preload: 'media', reduceInlineStyles: false, allowRules: [/data-theme/] },
    includedRoutes: (paths) => paths.filter((p) => !p.includes(':')),
  },
  server: {
    proxy: {},
  },
});
