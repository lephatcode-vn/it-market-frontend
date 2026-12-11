import { ref } from 'vue';

const KEY = 'itm-theme';
const COLORS = { dark: '#061226', light: '#D4E7F7' };
const theme = ref('dark');
let ready = false;

function postToFrames(value) {
  document.querySelectorAll('iframe[data-theme-sync]').forEach((frame) => {
    try {
      frame.contentWindow?.postMessage({ type: 'itm-theme', theme: value }, window.location.origin);
    } catch {
      return;
    }
  });
}

export function currentTheme() {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function useTheme() {
  if (!ready && typeof document !== 'undefined') {
    theme.value = currentTheme();
    ready = true;
  }
  function apply(value) {
    theme.value = value;
    document.documentElement.dataset.theme = value;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[value]);
    postToFrames(value);
    try {
      localStorage.setItem(KEY, value);
    } catch {
      return;
    }
  }
  function toggle() {
    apply(theme.value === 'light' ? 'dark' : 'light');
  }
  return { theme, toggle, apply };
}
