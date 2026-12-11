import { fetchJSON } from '/lib/fetcher.js';
import { bubbleRadius } from '/lib/chart-math.js';

const L = window.L;
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
const COLOR_VAR = { 'TP.HCM': '--pr', 'Hà Nội': '--pr2', 'Đà Nẵng': '--ac' };
const msg = document.querySelector('[data-msg]');

const map = L.map('map', {
  zoomControl: true,
  scrollWheelZoom: false,
  attributionControl: true,
}).setView([16.2, 106.3], 5);
let tiles = null;
let circles = [];
const ISLANDS = [
  { name: 'Quần đảo Hoàng Sa (Việt Nam)', lat: 16.5, lng: 112.0 },
  { name: 'Quần đảo Trường Sa (Việt Nam)', lat: 9.8, lng: 114.2 },
];

function css(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function setTiles() {
  if (tiles) return;
  tiles = L.tileLayer(TILE, { maxZoom: 12, minZoom: 4, attribution: ATTR }).addTo(map);
}

function paint() {
  for (const { layer, region } of circles) {
    const color = css(COLOR_VAR[region] || '--mu');
    layer.setStyle({ color, fillColor: color });
  }
}

function applyTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  if (document.documentElement.dataset.theme === t) return;
  document.documentElement.dataset.theme = t;
  paint();
}

function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

function draw(geo) {
  const max = Math.max(...geo.districts.map((d) => d.count));
  const points = [];
  circles = geo.districts
    .slice()
    .sort((a, b) => b.count - a.count)
    .map((d) => {
      const layer = L.circleMarker([d.lat, d.lng], {
        radius: bubbleRadius(d.count, max, 26),
        weight: 1.5,
        opacity: 0.9,
        fillOpacity: 0.35,
      })
        .bindPopup(
          `<b>${esc(d.district)}, ${esc(d.city)}</b><br>${d.count.toLocaleString('vi-VN')} tin đang mở<br><small>Dẫn đầu: ${esc(d.topField)}</small>`,
        )
        .addTo(map);
      points.push([d.lat, d.lng]);
      return { layer, region: d.region };
    });
  for (const l of geo.labels) {
    L.tooltip({
      permanent: true,
      direction: 'right',
      offset: [30, 0],
      className: 'maplab',
      interactive: false,
    })
      .setLatLng([l.lat, l.lng])
      .setContent(`${esc(l.name)} · ${l.count.toLocaleString('vi-VN')}`)
      .addTo(map);
  }
  for (const i of ISLANDS) {
    points.push([i.lat, i.lng]);
    L.circleMarker([i.lat, i.lng], {
      radius: 4,
      weight: 1.5,
      color: css('--ac'),
      fillColor: css('--ac'),
      fillOpacity: 0.9,
      interactive: false,
    }).addTo(map);
    L.tooltip({
      permanent: true,
      direction: 'right',
      offset: [8, 0],
      className: 'maplab maplab--island',
      interactive: false,
    })
      .setLatLng([i.lat, i.lng])
      .setContent(esc(i.name))
      .addTo(map);
  }
  map.fitBounds(L.latLngBounds(points).pad(0.12), { maxZoom: 6 });
  paint();
}

async function load() {
  msg.hidden = true;
  try {
    const geo = await fetchJSON('/data/geo.json', { cacheKey: 'geo', ttl: 3600000 });
    draw(geo);
  } catch {
    msg.innerHTML = '<p>Không tải được dữ liệu bản đồ.</p><button type="button">Thử lại</button>';
    msg.hidden = false;
    msg.querySelector('button').addEventListener('click', load, { once: true });
  }
}

window.addEventListener('message', (e) => {
  if (e.origin !== window.location.origin) return;
  if (e.data && e.data.type === 'itm-theme') applyTheme(e.data.theme);
});

setTiles();
load();
