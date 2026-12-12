<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import FailState from '../components/FailState.vue';
import { usePageHead } from '../composables/usePageHead.js';
import { failInfo } from '../composables/useStatus.js';
import { currentTheme } from '../composables/useTheme.js';
import { fetchJSON } from '../shared/lib/fetcher.js';
import { formatNumber } from '../shared/lib/format.js';
import { salaryChart, salaryInsight, skillBars, formatVi } from '../shared/lib/chart-math.js';
import { skillClass, skillIcon } from '../shared/lib/skill-icons.js';
import { salaryTableHTML, nextSort } from '../shared/lib/salary-table.js';
import { fieldIcon, fieldKey } from '../shared/lib/job-badges.js';
import meta from '../../public/data/meta.json';
import '../shared/styles/pages/analysis.css';

usePageHead({
  title: 'Phân tích lương, kỹ năng và khu vực – ITMarket',
  description:
    'Lương IT theo năm kinh nghiệm, top kỹ năng được săn đón và bản đồ phân bố tin tuyển dụng tháng 11/2026.',
  path: '/phan-tich',
});

const TTL = 3600000;
const SECTIONS = [
  ['luong', 'Lương', '01'],
  ['kynang', 'Kỹ năng', '02'],
  ['khuvuc', 'Khu vực', '03'],
  ['bangluong', 'Bảng lương', '04'],
];
const total = ref(formatNumber(meta.openJobs));
const updated = ref(meta.updatedLabel.split(' · ')[0]);
const salary = ref(null);
const salaryError = ref(null);
const role = ref('Data');
const skills = ref(null);
const skillsError = ref(null);
const geo = ref(null);
const geoError = ref(null);
const mapSrc = ref('');
const active = ref('luong');
let io = null;

const field = computed(() => salary.value?.fields.find((f) => f.key === role.value));
const cells = computed(() => salary.value?.cells[role.value] || []);
const plotEl = ref(null);
const plotW = ref(0);
let plotObserver = null;
const plotSvg = computed(() =>
  salary.value && plotW.value ? salaryChart(salary.value, role.value, { width: plotW.value }) : '',
);

function observePlot(node, old) {
  if (typeof ResizeObserver === 'undefined') {
    if (node) plotW.value = node.clientWidth || 760;
    return;
  }
  if (!plotObserver) {
    plotObserver = new ResizeObserver(() => {
      const w = plotEl.value?.clientWidth || 0;
      if (w && Math.abs(w - plotW.value) > 4) plotW.value = w;
    });
  }
  if (old) plotObserver.unobserve(old);
  if (node) {
    plotObserver.observe(node);
    plotW.value = node.clientWidth || 760;
  }
}

watch(plotEl, observePlot, { flush: 'post' });
const insight = computed(() =>
  salary.value ? salaryInsight(field.value.label, cells.value) : null,
);
const plotLabel = computed(() => {
  if (!salary.value) return 'Biểu đồ lương theo năm kinh nghiệm';
  return `Lương trung vị ${field.value.label} theo năm kinh nghiệm: ${salary.value.buckets
    .map(
      (b, i) =>
        `${b.label} ${formatVi(cells.value[i].p50)} triệu (25–75%: ${formatVi(cells.value[i].p25)}–${formatVi(cells.value[i].p75)})`,
    )
    .join('; ')}.`;
});
const tableEl = ref(null);
const tableSort = ref({ sort: null, dir: 'desc' });
const tableIcon = (key) => `<span class="ftile fc--${fieldKey(key)}">${fieldIcon(key, 16)}</span>`;
const tableHTML = computed(() =>
  salary.value && salary.value.fields.length
    ? salaryTableHTML(salary.value, { ...tableSort.value, current: role.value }, tableIcon)
    : '',
);

async function onTableClick(e) {
  const b = e.target.closest('[data-sort]');
  if (!b) return;
  const key = b.dataset.sort;
  tableSort.value = nextSort(tableSort.value, key);
  await nextTick();
  tableEl.value?.querySelector(`[data-sort="${key}"]`)?.focus();
}

const period = computed(() => (salary.value ? salary.value.period.toLowerCase() : 'tháng 11/2026'));
const top = computed(() => (skills.value ? skillBars(skills.value.top8) : []));
const pairNote = computed(() => {
  if (!skills.value) return '';
  const first = skills.value.pairs[0];
  return `Đọc: trong các tin yêu cầu ${first.label}, ${first.items[0].pct}% cũng yêu cầu ${first.items[0].name}.`;
});

async function loadMeta() {
  try {
    const m = await fetchJSON('/data/meta.json', { cacheKey: 'meta', ttl: TTL });
    total.value = formatNumber(m.openJobs);
    updated.value = m.updatedLabel.split(' · ')[0];
  } catch {
    return;
  }
}

async function loadSalary() {
  salaryError.value = null;
  try {
    salary.value = await fetchJSON('/data/salary.json', { cacheKey: 'salary', ttl: TTL });
  } catch (err) {
    salaryError.value = failInfo(err, { file: 'data/salary.json' });
  }
}

async function loadSkills() {
  skillsError.value = null;
  try {
    skills.value = await fetchJSON('/data/skills.json', { cacheKey: 'skills', ttl: TTL });
  } catch (err) {
    skillsError.value = failInfo(err, { file: 'data/skills.json' });
  }
}

async function loadGeo() {
  geoError.value = null;
  try {
    geo.value = await fetchJSON('/data/geo.json', { cacheKey: 'geo', ttl: TTL });
  } catch (err) {
    geoError.value = failInfo(err, { file: 'data/geo.json' });
  }
}

onMounted(() => {
  mapSrc.value = `/map/?theme=${currentTheme()}`;
  loadMeta();
  loadSalary();
  loadSkills();
  loadGeo();
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        const vis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) active.value = vis[0].target.id;
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    document.querySelectorAll('.an-sec').forEach((s) => io.observe(s));
  }
});
onBeforeUnmount(() => {
  io?.disconnect();
  plotObserver?.disconnect();
});
</script>

<template>
  <main id="main" class="wrap an">
    <div class="an-head">
      <div>
        <h1 class="dot-text an-title">PHÂN TÍCH</h1>
        <p class="an-sub">
          <span>{{ total }}</span> tin tuyển dụng · <span>{{ period }}</span> · cập nhật
          <span>{{ updated }}</span>
        </p>
      </div>
      <nav class="an-nav" aria-label="Khu vực phân tích">
        <a
          v-for="[id, label, n] in SECTIONS"
          :key="id"
          :href="`#${id}`"
          :aria-current="active === id ? 'true' : 'false'"
          ><span class="an-nav__n" aria-hidden="true">{{ n }}</span
          >{{ label }}</a
        >
      </nav>
    </div>

    <section id="luong" class="an-sec" aria-labelledby="luong-h">
      <div class="an-sec__head">
        <div>
          <div class="an-eyebrow">
            <span class="circ" aria-hidden="true">1</span> PHÂN TÍCH LƯƠNG
          </div>
          <h2 id="luong-h">
            Lương <span>{{ field ? field.label : 'Data' }}</span> tăng thế nào theo năm kinh nghiệm?
          </h2>
        </div>
        <div class="an-roles" role="group" aria-label="Chọn mảng">
          <template v-if="salary">
            <button
              v-for="f in salary.fields"
              :key="f.key"
              type="button"
              :aria-pressed="f.key === role ? 'true' : 'false'"
              @click="role = f.key"
            >
              {{ f.label }}
            </button>
          </template>
        </div>
      </div>
      <div class="an-salary">
        <FailState v-if="salaryError" :info="salaryError" @retry="loadSalary" />
        <template v-else>
          <div class="an-chart">
            <div class="an-legend">
              <span><b class="an-legend__med" aria-hidden="true">━</b> Trung vị</span
              ><span><b class="an-legend__band" aria-hidden="true">▮</b> Khoảng 25–75% số tin</span
              ><span><b class="an-legend__other" aria-hidden="true">━</b> Các mảng khác</span
              ><span>Đơn vị: triệu đồng / tháng · rê chuột vào từng điểm để xem chi tiết</span>
            </div>
            <div
              ref="plotEl"
              class="an-plot"
              role="img"
              :aria-label="plotLabel"
              v-html="plotSvg"
            ></div>
          </div>
          <div class="an-side">
            <div class="an-stat">
              <div class="an-stat__k">MỚI RA TRƯỜNG</div>
              <div class="an-stat__v">
                <span
                  ><template v-if="insight">{{ formatVi(insight.start) }}</template
                  ><span v-else class="sk sk--stat"></span></span
                ><span> tr</span>
              </div>
            </div>
            <div class="an-stat">
              <div class="an-stat__k">SAU 5 NĂM</div>
              <div class="an-stat__v">
                <span
                  ><template v-if="insight">{{ formatVi(insight.five) }}</template
                  ><span v-else class="sk sk--stat"></span></span
                ><span> tr</span>
              </div>
            </div>
            <div class="an-stat an-stat--insight">
              <div class="an-stat__k">NHẬN XÉT TỰ ĐỘNG</div>
              <p data-insight aria-live="polite">
                <template v-if="insight">{{ insight.text }}</template>
                <template v-else
                  ><span class="sk" style="height: 14px; margin-bottom: 8px"></span
                  ><span class="sk" style="height: 14px; width: 70%"></span
                ></template>
              </p>
            </div>
          </div>
        </template>
      </div>
    </section>

    <section id="kynang" class="an-sec" aria-labelledby="kynang-h">
      <div>
        <div class="an-eyebrow">
          <span class="circ" aria-hidden="true">2</span> PHÂN TÍCH KỸ NĂNG
        </div>
        <h2 id="kynang-h">Kỹ năng nào đang được săn đón?</h2>
      </div>
      <div class="an-skills">
        <FailState v-if="skillsError" :info="skillsError" @retry="loadSkills" />
        <template v-else>
          <div class="an-box">
            <h3>Top 8 theo số tin yêu cầu</h3>
            <div class="an-top" data-top>
              <template v-if="skills">
                <div v-for="s in top" :key="s.name" class="an-row" :class="skillClass(s.name)">
                  <span class="an-row__name"
                    ><span class="skico-wrap" v-html="skillIcon(s.name)"></span>{{ s.name }}</span
                  ><span class="an-row__track"
                    ><span class="an-row__bar" :style="{ width: `${s.width}%` }"></span></span
                  ><span class="an-row__n">{{ formatNumber(s.n) }}</span
                  ><span class="an-row__t" :class="{ 'an-row__t--down': s.tone === 'down' }">{{
                    s.trendText
                  }}</span>
                </div>
              </template>
              <template v-else>
                <span v-for="i in 8" :key="i" class="sk" style="height: 12px"></span>
              </template>
            </div>
          </div>
          <div class="an-box">
            <h3>Kỹ năng hay đi cùng nhau</h3>
            <div class="an-pairs">
              <template v-if="skills">
                <div v-for="p in skills.pairs" :key="p.label" class="an-pair">
                  <span class="an-pair__base" :class="skillClass(p.base)"
                    ><span class="skico-wrap" v-html="skillIcon(p.base)"></span>{{ p.label }}</span
                  ><span class="an-pair__arrow" aria-hidden="true">→</span
                  ><span v-for="it in p.items" :key="it.name" :class="skillClass(it.name)"
                    ><span class="skico-wrap" v-html="skillIcon(it.name)"></span>{{ it.name }}
                    {{ it.pct }}%</span
                  >
                </div>
              </template>
            </div>
            <p class="an-note">{{ pairNote }}</p>
          </div>
        </template>
      </div>
    </section>

    <section id="khuvuc" class="an-sec" aria-labelledby="khuvuc-h">
      <div class="an-sec__head">
        <div>
          <div class="an-eyebrow">
            <span class="circ" aria-hidden="true">3</span> PHÂN BỐ KHU VỰC
          </div>
          <h2 id="khuvuc-h">Tin tuyển dụng nằm ở đâu?</h2>
        </div>
        <span class="an-badge">Bấm vào vòng tròn để xem chi tiết</span>
      </div>
      <div class="an-geo">
        <div class="an-map">
          <iframe
            data-map
            data-theme-sync
            title="Bản đồ phân bố tin tuyển dụng IT"
            loading="lazy"
            :src="mapSrc || null"
          ></iframe>
        </div>
        <div class="an-regions">
          <FailState v-if="geoError" :info="geoError" @retry="loadGeo" />
          <template v-else-if="geo">
            <div v-for="r in geo.regions" :key="r.label" class="an-region">
              <span
                ><b>{{ r.label }}</b
                ><template v-if="r.leading.length"
                  ><br /><small>{{ r.leading.join(', ') }}</small></template
                ></span
              ><b>{{ r.pct }}%</b>
            </div>
          </template>
          <template v-else>
            <div v-for="i in 4" :key="i" class="an-region">
              <span class="sk" style="width: 60%; height: 16px"></span>
            </div>
          </template>
        </div>
      </div>
    </section>

    <section id="bangluong" class="an-sec" aria-labelledby="bangluong-h">
      <div class="an-sec__head">
        <div>
          <div class="an-eyebrow">
            <span class="circ" aria-hidden="true">4</span> BẢNG TRA LƯƠNG
          </div>
          <h2 id="bangluong-h">So sánh lương các lĩnh vực ở từng mốc kinh nghiệm</h2>
        </div>
        <ul class="an-tkey" aria-label="Cách đọc bảng">
          <li><span class="an-tkey__heat" aria-hidden="true"></span>Ô càng đậm, lương càng cao</li>
          <li>
            <span class="an-tb__lead" aria-hidden="true">Cao nhất mọi mốc</span>Lĩnh vực có lương
            cao nhất ở tất cả các mốc
          </li>
          <li>Bấm tiêu đề cột để sắp xếp</li>
        </ul>
      </div>
      <p class="an-note an-tbl__hint sm">Vuốt ngang để xem đủ các mốc kinh nghiệm.</p>
      <div
        ref="tableEl"
        class="an-tbl"
        role="region"
        aria-labelledby="st-cap"
        tabindex="0"
        @click="onTableClick"
      >
        <FailState v-if="salaryError" :info="salaryError" @retry="loadSalary" />
        <div v-else-if="tableHTML" class="an-tbl__wrap" v-html="tableHTML"></div>
        <p v-else-if="salary" class="an-tbl__empty">Chưa có dữ liệu lương để lập bảng.</p>
        <div v-else class="an-tbl__sk">
          <span class="sk" style="height: 18px; width: 45%"></span>
          <span v-for="i in 6" :key="i" class="sk" style="height: 44px"></span>
        </div>
      </div>
    </section>
  </main>
</template>
