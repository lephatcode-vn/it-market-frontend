const KEY = 'itm-theme';
const COLORS = { dark: '#061226', light: '#D4E7F7' };

export function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function syncControls(theme) {
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    btn.title = theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng';
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', COLORS[theme]);
}

export function postThemeToFrames(theme) {
  document.querySelectorAll('iframe[data-theme-sync]').forEach((frame) => {
    try {
      frame.contentWindow?.postMessage({ type: 'itm-theme', theme }, window.location.origin);
    } catch {
      return;
    }
  });
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  syncControls(theme);
  postThemeToFrames(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    return;
  }
}

export function initTheme() {
  syncControls(currentTheme());
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(currentTheme() === 'light' ? 'dark' : 'light'));
  });
}
