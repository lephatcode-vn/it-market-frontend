const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

const DIRECTIONS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};

const OWN_KEYS_ROLES = new Set(['tab', 'slider', 'radio', 'option', 'menuitem', 'spinbutton']);

function isTyping(el) {
  if (!el || el === document.body) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
  if (tag === 'INPUT') {
    const t = (el.getAttribute('type') || 'text').toLowerCase();
    return !['button', 'submit', 'reset', 'checkbox', 'radio', 'image', 'file'].includes(t);
  }
  return false;
}

function visible(el) {
  if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const s = getComputedStyle(el);
  return s.visibility !== 'hidden' && s.display !== 'none';
}

function score(from, to, dir) {
  const fx = from.left + from.width / 2;
  const fy = from.top + from.height / 2;
  const tx = to.left + to.width / 2;
  const ty = to.top + to.height / 2;
  const dx = tx - fx;
  const dy = ty - fy;
  let primary;
  let secondary;
  let overlap;
  if (dir === 'down') {
    if (to.top < from.top + from.height * 0.5 || dy <= 4) return Infinity;
    primary = dy;
    secondary = Math.abs(dx);
    overlap = to.left < from.right && to.right > from.left;
  } else if (dir === 'up') {
    if (to.bottom > from.bottom - from.height * 0.5 || dy >= -4) return Infinity;
    primary = -dy;
    secondary = Math.abs(dx);
    overlap = to.left < from.right && to.right > from.left;
  } else if (dir === 'right') {
    if (to.left < from.left + from.width * 0.5 || dx <= 4) return Infinity;
    primary = dx;
    secondary = Math.abs(dy);
    overlap = to.top < from.bottom && to.bottom > from.top;
  } else {
    if (to.right > from.right - from.width * 0.5 || dx >= -4) return Infinity;
    primary = -dx;
    secondary = Math.abs(dy);
    overlap = to.top < from.bottom && to.bottom > from.top;
  }
  return primary + secondary * (overlap ? 0.5 : 3);
}

function firstInViewport(scope) {
  return [...scope.querySelectorAll(FOCUSABLE)].find((el) => {
    if (!visible(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0;
  });
}

function move(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const dir = DIRECTIONS[e.key] || DIRECTIONS[e.key.length === 1 ? e.key.toLowerCase() : ''];
  if (!dir) return;
  const active = document.activeElement;
  if (isTyping(active)) return;
  const isLetter = e.key.length === 1;
  if (!active || active === document.body || active === document.documentElement) {
    if (!isLetter) return;
    const first = firstInViewport(document);
    if (first) {
      e.preventDefault();
      first.focus();
    }
    return;
  }
  if (OWN_KEYS_ROLES.has(active.getAttribute('role'))) return;
  if (active.closest('[role="listbox"], [role="menu"], [role="tablist"], [role="slider"]')) return;
  const scope = active.closest('[role="dialog"], [aria-modal="true"]') || document;
  const from = active.getBoundingClientRect();
  let best = null;
  let bestScore = Infinity;
  for (const el of scope.querySelectorAll(FOCUSABLE)) {
    if (el === active || !visible(el)) continue;
    const s = score(from, el.getBoundingClientRect(), dir);
    if (s < bestScore) {
      bestScore = s;
      best = el;
    }
  }
  if (!best) return;
  e.preventDefault();
  best.focus();
}

export function initSpatialNav() {
  document.addEventListener('keydown', move);
  return () => document.removeEventListener('keydown', move);
}
