<script setup>
import { useToasts } from '../composables/useToast.js';

const ICONS = { ok: '✓', info: 'i', warn: '!', err: '✕' };
const toasts = useToasts();
</script>

<template>
  <div class="toast-region">
    <div
      v-for="t in toasts"
      :key="t.id"
      class="toast"
      :class="`toast--${t.kind}`"
      :role="t.kind === 'err' ? 'alert' : 'status'"
    >
      <span class="toast__icon" aria-hidden="true">{{ ICONS[t.kind] }}</span><span
        ><b>{{ t.title }}</b
        ><template v-if="t.text"
          ><br /><span class="toast__text">{{ t.text }}</span></template
        ></span
      >
    </div>
  </div>
</template>
