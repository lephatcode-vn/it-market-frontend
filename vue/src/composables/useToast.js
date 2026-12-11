import { ref } from 'vue';

const toasts = ref([]);
let seq = 0;

export function toast({ kind = 'info', title, text = '', duration = 4000 }) {
  const id = ++seq;
  toasts.value.push({ id, kind, title, text });
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }, duration);
}

export function useToasts() {
  return toasts;
}
