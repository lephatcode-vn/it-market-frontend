<script setup>
import { usePageHead } from '../composables/usePageHead.js';
import '../shared/styles/pages/states.css';

usePageHead({
  title: 'Không tìm thấy trang – ITMarket',
  description: 'Trang bạn tìm không tồn tại hoặc tin tuyển dụng đã hết hạn.',
  path: '/404',
  robots: 'noindex',
});
</script>

<template>
  <main id="main" class="wrap nf">
    <div class="state nf__box">
      <div class="dot-text nf__code" aria-hidden="true">404</div>
      <h1 class="nf__title">Trang này đã chìm xuống đáy biển</h1>
      <p>Đường dẫn có thể đã bị đổi hoặc tin tuyển dụng đã hết hạn.</p>
      <div class="state__actions">
        <RouterLink class="btn btn--primary" to="/">Về trang chủ</RouterLink
        ><RouterLink class="btn btn--outline" to="/viec-lam">Tìm việc làm</RouterLink>
      </div>
    </div>
  </main>
</template>
