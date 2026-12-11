<script setup>
defineProps({ info: { type: Object, required: true } });
defineEmits(['retry']);
</script>

<template>
  <div v-if="info.offline" class="state state--block" role="alert">
    <span class="state__icon"
      ><svg
        width="40"
        height="40"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
        <path d="M12 19.5h.01M3 3l18 18" /></svg
    ></span>
    <h3>Bạn đang ngoại tuyến</h3>
    <p>
      Dữ liệu đang hiển thị được lưu từ lần truy cập trước (06:00). Tin AI cần kết nối mạng để cập
      nhật.
    </p>
    <button type="button" class="btn btn--primary" @click="$emit('retry')">Kết nối lại</button>
  </div>
  <div v-else class="state state--block" role="alert">
    <span class="state__icon state__icon--err"
      ><svg
        width="40"
        height="40"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M12 8v5M12 16.5v.5" />
        <path
          d="M10.3 3.9 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
        /></svg
    ></span>
    <h3>{{ info.title }}</h3>
    <p>
      <template v-if="info.file"
        >Tệp <code>{{ info.file }}</code> không phản hồi. </template
      >Hãy thử lại sau ít phút.
    </p>
    <div class="state__actions">
      <button type="button" class="btn btn--primary" @click="$emit('retry')">Thử lại</button
      ><button type="button" class="btn btn--outline" data-demo="Cảm ơn bạn, lỗi đã được ghi nhận.">
        Báo lỗi
      </button>
    </div>
    <span class="state__code">Mã lỗi: {{ info.code }} · {{ info.time }}</span>
  </div>
</template>
