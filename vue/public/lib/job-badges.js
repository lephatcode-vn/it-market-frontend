const FIELDS = {
  data: {
    label: 'Data',
    d: 'M12 3c4.42 0 8 1.34 8 3s-3.58 3-8 3-8-1.34-8-3 3.58-3 8-3zM4 9.2C5.6 10.3 8.6 11 12 11s6.4-.7 8-1.8V12c0 1.66-3.58 3-8 3s-8-1.34-8-3zm0 6c1.6 1.1 4.6 1.8 8 1.8s6.4-.7 8-1.8V18c0 1.66-3.58 3-8 3s-8-1.34-8-3z',
  },
  ai: {
    label: 'AI / ML',
    d: 'M11 2l2.1 5.9L19 10l-5.9 2.1L11 18l-2.1-5.9L3 10l5.9-2.1zM18.5 14l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z',
  },
  frontend: {
    label: 'Frontend',
    d: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 5v9h16V9zm2-3.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm.3 6.2 1.4 1.4-1.6 1.4 1.6 1.4-1.4 1.4-3-2.8zm5.4 0 3 2.8-3 2.8-1.4-1.4 1.6-1.4-1.6-1.4z',
  },
  backend: {
    label: 'Backend',
    d: 'M4 3h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm0 10h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1zm3-7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm0 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM11 6v2h7V6zm0 10v2h7v-2z',
  },
  devops: {
    label: 'DevOps',
    d: 'M6.5 20a5.5 5.5 0 0 1-.9-10.93A7 7 0 0 1 19.1 8.1 6 6 0 0 1 18 20zm5.5-9.5L8.5 14H11v3.5h2V14h2.5z',
  },
  mobile: {
    label: 'Mobile',
    d: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 3v13h8V5zm4 14.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  },
};

const FIELD_ALIAS = { 'ai/ml': 'ai', 'ai / ml': 'ai' };

const LEVELS = { intern: 1, fresher: 1, junior: 2, middle: 3, senior: 4, lead: 5 };

const MODES = {
  remote: {
    key: 'remote',
    d: 'M12 3 2 11h3v9h5v-6h4v6h5v-9h3zm0 2.7 5 4V18h-1v-6H8v6H7V9.7z',
  },
  hybrid: {
    key: 'hybrid',
    d: 'M16 3l5 5-5 5v-3.5H9v-3h7zM8 11v3.5h7v3H8V21l-5-5z',
  },
  'tại văn phòng': {
    key: 'office',
    d: 'M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4h2a2 2 0 0 1 2 2v10h-6v-4h-4v4zm4-14v2h2V7zm4 0v2h2V7zm-4 4v2h2v-2zm4 0v2h2v-2zm4 2v2h2v-2z',
  },
};

const PIN =
  'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z';

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const svg = (d, size, cls) =>
  `<svg class="${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false"><path fill="currentColor" d="${d}"/></svg>`;

export function fieldKey(field) {
  const k = String(field || '').toLowerCase();
  return FIELD_ALIAS[k] || (FIELDS[k] ? k : 'backend');
}

export function fieldLabel(field) {
  return FIELDS[fieldKey(field)].label;
}

export function fieldIcon(field, size = 18) {
  return svg(FIELDS[fieldKey(field)].d, size, 'fico');
}

export function levelRank(level) {
  return LEVELS[String(level || '').toLowerCase()] || 1;
}

export function levelIcon(level) {
  const rank = levelRank(level);
  const bars = [1, 2, 3, 4, 5]
    .map((i) => {
      const h = 3 + i * 3;
      return `<rect x="${i * 4 - 2.5}" y="${20 - h}" width="2.6" height="${h}" rx="1.2" fill="currentColor"${i > rank ? ' opacity="0.28"' : ''}/>`;
    })
    .join('');
  return `<svg class="tgico" viewBox="0 0 22 22" width="14" height="14" aria-hidden="true" focusable="false">${bars}</svg>`;
}

export function modeKey(mode) {
  return (MODES[String(mode || '').toLowerCase()] || MODES['tại văn phòng']).key;
}

export function modeIcon(mode) {
  return svg((MODES[String(mode || '').toLowerCase()] || MODES['tại văn phòng']).d, 14, 'tgico');
}

export function pinIcon(size = 14) {
  return svg(PIN, size, 'tgico');
}

export function jobTags(job, place) {
  const lv = String(job.level || '').toLowerCase();
  return (
    `<span class="tg tg--lv tg--${esc(lv)}">${levelIcon(job.level)}${esc(job.level)}</span>` +
    `<span class="tg tg--${modeKey(job.workMode)}">${modeIcon(job.workMode)}${esc(job.workMode)}</span>` +
    `<span class="tg tg--city">${pinIcon()}${esc(place ?? job.city)}</span>`
  );
}
