<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import FailState from './FailState.vue';
import { toast } from '../composables/useToast.js';
import { formatNumber, formatSalary } from '../shared/lib/format.js';

const props = defineProps({
  job: { type: Object, required: true },
  company: { type: Object, default: null },
  detail: { type: Object, default: null },
  error: { type: Object, default: null },
  focusOnOpen: { type: Boolean, default: false },
});
const emit = defineEmits(['close', 'retry']);

const TABS = [
  ['tong', 'Tổng quan'],
  ['kn', 'Yêu cầu'],
  ['luong', 'Lương & phúc lợi'],
  ['cty', 'Công ty'],
];
const SAVED_KEY = 'itm-saved';
const root = ref(null);
const closeBtn = ref(null);
const tabRefs = ref({});
const tab = ref('tong');
const saved = ref(false);

const c = computed(
  () => props.company || { letter: '?', color: '#4C8DFF', name: '', industry: '' },
);
const addr = computed(() =>
  props.detail ? `${props.detail.district}, ${props.detail.city}` : props.job.city,
);
const salaryInfo = computed(() => {
  if (!props.detail) return null;
  const { s, m } = props.detail.ref;
  const scale = Math.max(60, s, m);
  const w = (v) => `${Math.round((v / scale) * 220)}px`;
  const pct = Math.round((s / m - 1) * 100);
  const verdict =
    pct > 0
      ? `Cao hơn trung vị cùng vị trí khoảng ${pct}% (theo điểm giữa khoảng lương).`
      : pct < 0
        ? `Thấp hơn trung vị cùng vị trí khoảng ${-pct}% (theo điểm giữa khoảng lương).`
        : 'Ngang mức trung vị thị trường cho cùng vị trí.';
  return { ws: w(s), wm: w(m), m, verdict };
});

function readSaved() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function toggleSave() {
  const set = readSaved();
  const on = !set.has(props.job.slug);
  if (on) set.add(props.job.slug);
  else set.delete(props.job.slug);
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify([...set]));
  } catch {
    return;
  } finally {
    saved.value = on;
  }
  toast(
    on
      ? { kind: 'ok', title: 'Đã lưu tin', text: `${props.job.title} · ${c.value.name}` }
      : { kind: 'info', title: 'Đã bỏ lưu tin', text: props.job.title },
  );
}

function selectTab(id, focus) {
  tab.value = id;
  if (focus) nextTick(() => tabRefs.value[id]?.focus());
}

function onTabKey(e, id) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  const ids = TABS.map((x) => x[0]);
  let i = ids.indexOf(id);
  if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
  if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
  if (e.key === 'Home') i = 0;
  if (e.key === 'End') i = ids.length - 1;
  selectTab(ids[i], true);
}

function trap(e) {
  if (e.key !== 'Tab') return;
  const f = [
    ...root.value.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]'),
  ].filter((n) => n.offsetParent !== null);
  if (!f.length) return;
  const first = f[0];
  const last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

watch(
  () => props.detail,
  () => {
    if (root.value?.contains(document.activeElement)) nextTick(() => closeBtn.value?.focus());
  },
);

onMounted(() => {
  saved.value = readSaved().has(props.job.slug);
  if (props.focusOnOpen) closeBtn.value?.focus();
});
</script>

<template>
  <aside ref="root" class="drawer" role="dialog" aria-labelledby="drawer-title" @keydown="trap">
    <div class="drawer__top">
      <span class="drawer__grab" aria-hidden="true"></span>
      <div class="drawer__co">
        <span
          ><span class="logo logo--big" :style="{ background: c.color }" aria-hidden="true">{{
            c.letter
          }}</span
          ><span
            ><b>{{ c.name }}</b
            ><span class="drawer__industry">{{ c.industry }}</span></span
          ></span
        >
        <button
          ref="closeBtn"
          type="button"
          class="drawer__close"
          aria-label="Đóng ngăn chi tiết"
          @click="emit('close')"
        >
          ✕
        </button>
      </div>
      <h2 id="drawer-title">{{ job.title }}</h2>
      <div class="tags">
        <span>{{ job.level }}</span><span>{{ job.workMode }}</span
        ><span>{{ addr }}</span>
      </div>
      <b class="drawer__salary"
        >{{ formatSalary(job.salaryMin, job.salaryMax) }}<span>triệu / tháng · gross</span></b
      >
    </div>
    <div class="drawer__tabs" role="tablist" aria-label="Thông tin việc làm">
      <button
        v-for="[id, label] in TABS"
        :id="`tab-${id}`"
        :key="id"
        :ref="(el) => (tabRefs[id] = el)"
        type="button"
        role="tab"
        aria-controls="drawer-panel"
        :aria-selected="id === tab ? 'true' : 'false'"
        :tabindex="id === tab ? 0 : -1"
        @click="selectTab(id, false)"
        @keydown="onTabKey($event, id)"
      >
        {{ label }}
      </button>
    </div>
    <div
      v-if="detail"
      id="drawer-panel"
      class="drawer__panel"
      role="tabpanel"
      :aria-labelledby="`tab-${tab}`"
      tabindex="0"
    >
      <template v-if="tab === 'kn'">
        <div v-for="r in detail.skillReqs" :key="r.name" class="req">
          <span class="req__name">{{ r.name }}</span><span class="req__track"
            ><span
              class="req__bar"
              :class="{ 'req__bar--must': r.score >= 85 }"
              :style="{ width: `${r.score}%` }"
            ></span></span
          ><span class="req__lvl">{{ r.level }}</span>
        </div>
        <p class="muted" style="margin-top: 4px; font-size: 14px">
          Kinh nghiệm yêu cầu: <b>{{ detail.expText }}</b>
        </p>
      </template>
      <template v-else-if="tab === 'luong'">
        <div class="cmp">
          <div class="cmp__row">
            <span>Tin này</span><span class="cmp__bar" :style="{ width: salaryInfo.ws }"></span
            ><b>{{ formatSalary(detail.salaryMin, detail.salaryMax) }}</b>
          </div>
          <div class="cmp__row cmp__row--m">
            <span>Thị trường</span
            ><span class="cmp__bar cmp__bar--m" :style="{ width: salaryInfo.wm }"></span
            ><b>TV {{ formatNumber(salaryInfo.m) }} tr</b>
          </div>
        </div>
        <p class="verdict">{{ salaryInfo.verdict }}</p>
        <b class="drawer__h">Phúc lợi</b>
        <div class="perks">
          <span v-for="b in detail.benefits" :key="b">{{ b }}</span>
        </div>
      </template>
      <template v-else-if="tab === 'cty'">
        <p class="muted">
          <b>{{ c.name }}</b> · {{ c.industry }} · {{ c.size }} nhân sự.
        </p>
        <p class="muted">{{ c.about }}</p>
        <p>
          Đang tuyển thêm <b>{{ formatNumber(detail.companyOpenings) }}</b> vị trí trên ITMarket.
        </p>
      </template>
      <template v-else>
        <p class="muted">{{ detail.summary }}</p>
        <b class="drawer__h">Bạn sẽ làm</b>
        <div v-for="t in detail.responsibilities" :key="t" class="task">
          <span>{{ t }}</span>
        </div>
      </template>
    </div>
    <div v-else-if="error" class="drawer__panel">
      <FailState :info="error" @retry="emit('retry')" />
    </div>
    <template v-else>
      <div class="drawer__sk" aria-hidden="true">
        <span class="sk" style="width: 95%"></span><span class="sk" style="width: 80%"></span
        ><span class="sk" style="width: 40%; height: 16px; margin-top: 8px"></span
        ><span class="sk" style="width: 90%"></span><span class="sk" style="width: 85%"></span
        ><span class="sk" style="width: 70%"></span>
      </div>
    </template>
    <div class="drawer__foot">
      <button
        type="button"
        class="pbtn drawer__apply"
        data-demo="Tin tuyển dụng trong ITMarket là dữ liệu tạo sinh, không có trang gốc."
      >
        Ứng tuyển tại trang gốc ↗
      </button>
      <button
        type="button"
        class="drawer__save"
        aria-label="Lưu tin"
        :aria-pressed="saved ? 'true' : 'false'"
        @click="toggleSave"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M6 3h12v18l-6-4-6 4z" />
        </svg>
      </button>
    </div>
  </aside>
</template>
