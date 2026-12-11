<script setup>
import {
  computed,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';
import FailState from '../components/FailState.vue';
import JobDrawer from '../components/JobDrawer.vue';
import { usePageHead } from '../composables/usePageHead.js';
import { failInfo, debounce } from '../composables/useStatus.js';
import { fetchJSON, isAbort } from '../shared/lib/fetcher.js';
import { formatNumber, formatSalary, timeAgo } from '../shared/lib/format.js';
import {
  CHIPS,
  buildIndex,
  filterJobs,
  paginate,
  pageList,
  filterLabel,
  PAGE_SIZE,
  pageSizeFor,
} from '../shared/lib/filter.js';
import { readState, writeState } from '../shared/lib/url-state.js';
import meta from '../../public/data/meta.json';
import '../shared/styles/pages/jobs.css';

usePageHead({
  title: 'Việc làm IT đang tuyển – ITMarket',
  description: `Tìm và lọc ${formatNumber(meta.openJobs)} tin tuyển dụng IT đang mở theo lĩnh vực, cấp bậc, thành phố, hình thức làm việc và mức lương.`,
  path: '/viec-lam',
});

const TTL = 3600000;
const CITY_LABEL = { 'TP.HCM': 'TP.HCM', 'Hà Nội': 'Hà Nội', 'Đà Nẵng': 'Đà Nẵng' };
const route = useRoute();
const router = useRouter();

const openJobs = ref(formatNumber(meta.openJobs));
const updated = ref(meta.updatedLabel.split(' · ')[0]);
const index = shallowRef([]);
const companies = shallowRef(new Map());
const now = ref(Date.now());
const loaded = ref(false);
const error = ref(null);
const q = ref('');
const countEl = ref(null);
const gridEl = ref(null);
const chipsEl = ref(null);
const detail = ref(null);
const detailError = ref(null);
let detailCtrl = null;
let lastFocus = null;
const focusNext = ref(false);

const state = computed(() => readState(route.fullPath.split('?')[1] || ''));
const results = computed(() => (loaded.value ? filterJobs(index.value, state.value) : []));
const cols = ref(0);
const pageSize = computed(() => pageSizeFor(cols.value || 4, state.value.n));
const pg = computed(() => paginate(results.value.length, state.value.page, pageSize.value));
const pageJobs = computed(() => results.value.slice(pg.value.start, pg.value.end));
const pages = computed(() => (pg.value.pages > 1 ? pageList(pg.value.page, pg.value.pages) : []));
const label = computed(() => filterLabel(state.value, (c) => CITY_LABEL[c] || c));
const activeChipLabels = computed(() =>
  state.value.chips.map((id) => CHIPS.find((c) => c.id === id).label),
);
const currentJob = computed(() =>
  loaded.value && state.value.job ? index.value.find((x) => x.slug === state.value.job) : null,
);
const currentCompany = computed(() =>
  currentJob.value ? companies.value.get(currentJob.value.companyId) : null,
);

const href = (patch) => `/viec-lam${writeState({ ...state.value, ...patch })}`;

function go(patch, { push = false, keepPage = false } = {}) {
  const next = { ...state.value, ...patch };
  if (!keepPage && !('page' in patch)) next.page = 1;
  const to = `/viec-lam${writeState(next)}`;
  if (to === route.fullPath) return;
  router[push ? 'push' : 'replace'](to);
}

watch(
  () => state.value.q,
  (v) => {
    if (v !== q.value.trim()) q.value = v;
  },
  { immediate: true },
);

const onType = debounce(() => go({ q: q.value }), 250);

function toggleChip(id) {
  const chips = state.value.chips.includes(id)
    ? state.value.chips.filter((x) => x !== id)
    : [...state.value.chips, id];
  go({ chips });
}

function clearAll() {
  q.value = '';
  go({ q: '', city: '', chips: [] });
}

function scrollToCount() {
  countEl.value?.scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'start',
  });
}

function submit(e) {
  const city = e.target.elements.city.value;
  go({ q: q.value, city });
  if (matchMedia('(max-width: 760px)').matches) nextTick(scrollToCount);
}

function goPage(p) {
  go({ page: p, job: '' }, { push: true });
  nextTick(scrollToCount);
}

function openJob(e, slug) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
  e.preventDefault();
  if (state.value.job === slug) return;
  lastFocus = e.currentTarget;
  focusNext.value = true;
  const wasOpen = !!state.value.job;
  go({ job: slug }, { push: !wasOpen, keepPage: true });
}

function closeDrawer() {
  if (!state.value.job) return;
  go({ job: '' }, { push: true, keepPage: true });
}

async function loadDetail(job) {
  detailCtrl?.abort();
  detail.value = null;
  detailError.value = null;
  if (!job) return;
  detailCtrl = new AbortController();
  const file = `/data/jobs/detail-${String(job.file).padStart(2, '0')}.json`;
  try {
    const list = await fetchJSON(file, {
      signal: detailCtrl.signal,
      cacheKey: file,
      ttl: TTL,
      persist: false,
    });
    if (currentJob.value !== job) return;
    const d = list.find((x) => x.slug === job.slug);
    if (!d) throw Object.assign(new Error('missing'), { code: 'NOT_FOUND' });
    detail.value = markRaw(d);
  } catch (err) {
    if (isAbort(err) || currentJob.value !== job) return;
    detailError.value = failInfo(err, { title: 'Không tải được chi tiết tin', file });
  }
}

const mq = typeof window !== 'undefined' ? window.matchMedia('(max-width: 760px)') : null;
function syncSheet() {
  document.body.classList.toggle('sheet-open', !!(mq?.matches && currentJob.value));
}

watch(currentJob, (job, prev) => {
  if (!loaded.value) return;
  if (state.value.job && !job) {
    go({ job: '' }, { keepPage: true });
    return;
  }
  loadDetail(job);
  syncSheet();
  nextTick(() => {
    focusNext.value = false;
  });
  if (!job && prev) {
    nextTick(() => {
      const target =
        lastFocus && document.contains(lastFocus) ? lastFocus : gridEl.value?.querySelector('.jc');
      target?.focus();
    });
  }
});

function onKey(e) {
  if (e.key === 'Escape' && currentJob.value) {
    e.preventDefault();
    closeDrawer();
  }
}

async function load() {
  error.value = null;
  loaded.value = false;
  try {
    const [m, comps, jobs] = await Promise.all([
      fetchJSON('/data/meta.json', { cacheKey: 'meta', ttl: TTL }),
      fetchJSON('/data/companies.json', { cacheKey: 'companies', ttl: TTL }),
      fetchJSON('/data/jobs-index.json', { cacheKey: 'jobs-index', ttl: TTL }),
    ]);
    now.value = new Date(m.updatedAt).getTime();
    openJobs.value = formatNumber(m.openJobs);
    updated.value = m.updatedLabel.split(' · ')[0];
    companies.value = markRaw(new Map(comps.map((c) => [c.id, c])));
    index.value = markRaw(buildIndex(jobs, comps));
    loaded.value = true;
  } catch (err) {
    error.value = failInfo(err, { file: 'data/jobs-index.json' });
  }
}

let gridObserver = null;

function gridCols(node) {
  const t = getComputedStyle(node).gridTemplateColumns;
  return t && t !== 'none' ? t.trim().split(/\s+/).length : 1;
}

function onGridResize() {
  const node = gridEl.value;
  if (!node) return;
  const next = gridCols(node);
  if (next === cols.value) return;
  const first = (pg.value.page - 1) * pageSize.value;
  cols.value = next;
  const page = Math.floor(first / pageSize.value) + 1;
  if (loaded.value && page !== state.value.page) go({ page }, { keepPage: true });
}

watch(
  gridEl,
  (node, old) => {
    if (typeof ResizeObserver === 'undefined') {
      if (node) cols.value = gridCols(node);
      return;
    }
    if (!gridObserver) gridObserver = new ResizeObserver(onGridResize);
    if (old) gridObserver.unobserve(old);
    if (node) {
      gridObserver.observe(node);
      onGridResize();
    }
  },
  { flush: 'post' },
);

onMounted(() => {
  document.addEventListener('keydown', onKey);
  mq?.addEventListener('change', syncSheet);
  load();
});
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey);
  mq?.removeEventListener('change', syncSheet);
  document.body.classList.remove('sheet-open');
  detailCtrl?.abort();
  gridObserver?.disconnect();
});
</script>

<template>
  <main id="main" class="wrap wrap--wide jobs">
    <div class="jobs-head">
      <div>
        <h1 class="dot-text jobs-title">VIỆC LÀM</h1>
        <p class="jobs-sub">
          <b>{{ openJobs }}</b> tin đang mở · cập nhật lúc <span>{{ updated }}</span> hôm nay
        </p>
      </div>
      <div class="jobs-sort">
        <label for="sort">Sắp xếp</label>
        <select
          id="sort"
          name="sort"
          :value="state.sort"
          @change="go({ sort: $event.target.value })"
        >
          <option value="moi-nhat">Mới nhất</option>
          <option value="luong-cao">Lương cao nhất</option>
          <option value="phu-hop">Phù hợp nhất</option>
        </select>
        <label for="per">Hiển thị</label>
        <select
          id="per"
          name="per"
          :value="String(state.n)"
          @change="go({ n: Number($event.target.value) || 0 })"
        >
          <option value="0">Tự động</option>
          <option value="12">12 tin</option>
          <option value="24">24 tin</option>
          <option value="48">48 tin</option>
        </select>
      </div>
    </div>
    <form class="jobs-filter" role="search" action="/viec-lam" @submit.prevent="submit">
      <div class="jobs-filter__row">
        <div class="jobs-search">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <label for="q" class="sr-only">Tìm kiếm</label>
          <input
            id="q"
            v-model="q"
            name="q"
            type="search"
            placeholder="Vị trí, kỹ năng, công ty…"
            autocomplete="off"
            enterkeyhint="search"
            @input="onType"
          />
        </div>
        <label for="city" class="sr-only">Thành phố</label>
        <select
          id="city"
          name="city"
          :value="state.city"
          @change="go({ city: $event.target.value })"
        >
          <option value="">Tất cả thành phố</option>
          <option value="TP.HCM">TP. Hồ Chí Minh</option>
          <option value="Hà Nội">Hà Nội</option>
          <option value="Đà Nẵng">Đà Nẵng</option>
        </select>
        <button type="submit" class="pbtn jobs-submit">Tìm kiếm</button>
      </div>
      <div class="jobs-chips" role="group" aria-label="Lọc nhanh">
        <span class="jobs-chips__label" aria-hidden="true">LỌC</span
        ><span ref="chipsEl" class="jobs-chips__list"
          ><button
            v-for="c in CHIPS"
            :key="c.id"
            type="button"
            class="chip"
            :aria-pressed="state.chips.includes(c.id) ? 'true' : 'false'"
            @click="toggleChip(c.id)"
          >
            <span v-if="state.chips.includes(c.id)" aria-hidden="true">✓</span>{{ c.label }}
          </button></span
        >
        <button type="button" class="jobs-clear" @click="clearAll">Xóa bộ lọc</button>
      </div>
    </form>
    <p ref="countEl" class="jobs-count" data-count aria-live="polite">
      <template v-if="loaded">
        <template v-if="results.length"
          >Tìm thấy <b>{{ formatNumber(results.length) }} việc làm</b
          ><template v-if="label"> cho bộ lọc {{ label }}</template> · đang hiển thị
          {{ pg.from }}–{{ pg.to }}</template
        >
        <template v-else
          >Tìm thấy <b>0 việc làm</b
          ><template v-if="label"> cho bộ lọc {{ label }}</template></template
        >
      </template>
      <span v-else-if="!error" class="sk sk--line"></span>
    </p>
    <div class="jobs-layout">
      <section class="jobs-results" aria-label="Kết quả">
        <div ref="gridEl" class="jobs-grid" :aria-busy="!loaded && !error ? 'true' : null">
          <FailState v-if="error" :info="error" @retry="load" />
          <template v-else-if="!loaded">
            <div v-for="i in PAGE_SIZE" :key="i" class="jc jc--sk" aria-hidden="true">
              <span class="sk" style="width: 60%"></span
              ><span class="sk" style="width: 85%; height: 20px"></span
              ><span class="sk" style="width: 50%"></span
              ><span class="sk" style="width: 100%; margin-top: auto"></span>
            </div>
          </template>
          <div v-else-if="!results.length" class="empty">
            <span class="empty__icon" aria-hidden="true"
              ><svg
                width="44"
                height="44"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5M8.5 11h5" /></svg
            ></span>
            <div class="empty__body">
              <span class="eyebrow eyebrow--sm">TRẠNG THÁI RỖNG · KẾT QUẢ LỌC</span>
              <h3>Không có việc làm khớp bộ lọc</h3>
              <p v-if="activeChipLabels.length">
                Thử bỏ bớt điều kiện
                <template v-for="(a, i) in activeChipLabels" :key="a"
                  ><template v-if="i"> và </template><b>“{{ a }}”</b></template
                >, hoặc mở rộng sang thành phố khác.
              </p>
              <p v-else>Thử từ khóa ngắn hơn, bỏ dấu, hoặc mở rộng sang thành phố khác.</p>
            </div>
            <button type="button" class="btn btn--primary" @click="clearAll">Xóa bộ lọc</button>
          </div>
          <template v-else>
            <a
              v-for="j in pageJobs"
              :key="j.slug"
              class="jc"
              :href="href({ job: j.slug })"
              :data-job="j.slug"
              :aria-current="state.job === j.slug ? 'true' : 'false'"
              @click="openJob($event, j.slug)"
            >
              <span class="jc__top"
                ><span class="jc__co"
                  ><span
                    class="logo"
                    :style="{ background: companies.get(j.companyId)?.color || '#4C8DFF' }"
                    aria-hidden="true"
                    >{{ companies.get(j.companyId)?.letter || '?' }}</span
                  ><span>{{ j.company }}</span></span
                ><span class="jc__ago">{{ timeAgo(j.postedAt, now) }}</span></span
              >
              <span class="jc__title">{{ j.title }}</span>
              <span class="tags"
                ><span>{{ j.level }}</span
                ><span>{{ j.workMode }}</span
                ><span>{{ j.city }}</span></span
              >
              <span class="jc__bottom"
                ><span class="jc__skills">{{ j.skills.slice(0, 3).join(' · ') }}</span
                ><b class="jc__salary">{{ formatSalary(j.salaryMin, j.salaryMax) }} tr</b></span
              >
            </a>
          </template>
        </div>
        <nav v-if="loaded && pages.length" class="pager" aria-label="Phân trang">
          <a
            v-if="pg.page > 1"
            class="pager__arrow"
            :href="href({ page: pg.page - 1, job: '' })"
            aria-label="Trang trước"
            @click.prevent="goPage(pg.page - 1)"
            >‹</a
          >
          <span v-else aria-disabled="true" aria-label="Trang trước">‹</span>
          <template v-for="(n, i) in pages" :key="`${n}-${i}`">
            <span v-if="n === '…'" class="pager__gap" aria-hidden="true">…</span>
            <a
              v-else
              :href="href({ page: n, job: '' })"
              :aria-current="n === pg.page ? 'page' : null"
              :aria-label="n === pg.page ? null : `Trang ${n}`"
              @click.prevent="goPage(n)"
              >{{ n }}</a
            >
          </template>
          <a
            v-if="pg.page < pg.pages"
            class="pager__arrow"
            :href="href({ page: pg.page + 1, job: '' })"
            aria-label="Trang sau"
            @click.prevent="goPage(pg.page + 1)"
            >›</a
          >
          <span v-else aria-disabled="true" aria-label="Trang sau">›</span>
        </nav>
      </section>
      <div v-if="currentJob" class="scrim" @click="closeDrawer"></div>
      <JobDrawer
        v-if="currentJob"
        :key="currentJob.slug"
        :job="currentJob"
        :company="currentCompany"
        :detail="detail"
        :error="detailError"
        :focus-on-open="focusNext"
        @close="closeDrawer"
        @retry="loadDetail(currentJob)"
      />
    </div>
  </main>
</template>
