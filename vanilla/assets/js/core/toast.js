import { esc } from './dom.js';

const ICONS = { ok: '✓', info: 'i', warn: '!', err: '✕' };

function region() {
  let el = document.querySelector('.toast-region');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast-region';
    document.body.appendChild(el);
  }
  return el;
}

export function toast({ kind = 'info', title, text = '', duration = 4000 }) {
  const el = document.createElement('div');
  el.className = `toast toast--${kind}`;
  el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
  el.innerHTML = `<span class="toast__icon" aria-hidden="true">${ICONS[kind]}</span><span><b>${esc(title)}</b>${
    text ? `<br><span class="toast__text">${esc(text)}</span>` : ''
  }</span>`;
  region().appendChild(el);
  setTimeout(() => el.remove(), duration);
  return el;
}
