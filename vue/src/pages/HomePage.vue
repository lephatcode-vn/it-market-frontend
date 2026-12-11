<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import NewsCard from '../components/NewsCard.vue';
import FailState from '../components/FailState.vue';
import { usePageHead, SITE } from '../composables/usePageHead.js';
import { failInfo } from '../composables/useStatus.js';
import { fetchJSON } from '../shared/lib/fetcher.js';
import { formatNumber, formatDecimal, formatSalary, timeAgoLong } from '../shared/lib/format.js';
import { linePoints, pathFrom, areaFrom } from '../shared/lib/chart-math.js';
import { loadNews } from '../shared/lib/news.js';
import meta from '../../public/data/meta.json';
import '../shared/styles/pages/home.css';

usePageHead({
  title: 'ITMarket – Thị trường việc làm IT Việt Nam',
  description: `Xu hướng tuyển dụng, mức lương và kỹ năng IT được săn đón tại Việt Nam, tổng hợp từ ${formatNumber(meta.openJobs)} tin tuyển dụng tháng 11/2026.`,
  path: '/',
  jsonld: {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ITMarket',
    url: `${SITE}/`,
    inLanguage: 'vi',
    description: 'Website phân tích thị trường việc làm IT tại Việt Nam',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE}/viec-lam?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  },
});

const TTL = 3600000;
const LEVEL_COLORS = ['--bar1', '--bar2', '--pr', '--pr2'];
const REGION_COLORS = ['--pr', '--bar2', '--ac', '--s3'];
const router = useRouter();
const q = ref('');
const home = ref(null);
const streakCount = ref(11);
const homeError = ref(null);
const news = ref(null);
const newsError = ref(null);
const newsNow = ref(Date.now());

function submit() {
  const v = q.value.trim();
  router.push(v ? { path: '/viec-lam', query: { q: v } } : '/viec-lam');
}

const now = computed(() => (home.value ? new Date(home.value.updatedAt).getTime() : 0));
const vn = computed(() => new Date(now.value + 7 * 3600000));
const pad = (n) => String(n).padStart(2, '0');
const updated = computed(() =>
  home.value
    ? `${pad(vn.value.getUTCHours())}:${pad(vn.value.getUTCMinutes())} · ${pad(vn.value.getUTCDate())}/${pad(vn.value.getUTCMonth() + 1)}/${vn.value.getUTCFullYear()}`
    : '--:-- · --/--/----',
);
const openJobs = computed(() => (home.value ? formatNumber(home.value.openJobs) : '…'));
const month = computed(() => (home.value ? home.value.kpi.month : 11));

const sparkPoints = computed(() => {
  if (!home.value) return '';
  const values = home.value.kpi.spark;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const r = max - min || 1;
  return linePoints(values, {
    width: 190,
    height: 70,
    min: min - (r * 12) / 48,
    max: max + (r * 10) / 48,
  })
    .map((p) => `${p.x},${p.y}`)
    .join(' ');
});

const chart = computed(() => {
  if (!home.value) return null;
  const monthly = home.value.monthly;
  const values = monthly.map((m) => m.count);
  const step = 300;
  const lo = Math.floor(Math.min(...values) / step) * step;
  const pts = linePoints(values, { width: 760, height: 230, min: lo - 300, max: lo + 850 });
  const mid = Math.floor((monthly.length - 1) / 2);
  return {
    ticks: [lo + 2 * step, lo + step, lo],
    area: areaFrom(pts, 230),
    line: pathFrom(pts),
    last: pts[pts.length - 1],
    lastValue: values[values.length - 1],
    midX: pts[mid].x - 10,
    first: monthly[0].label,
    mid: monthly[mid].label,
    end: monthly[monthly.length - 1].label,
    label: `Số tin tuyển dụng theo tháng năm 2026: ${monthly.map((m) => `${m.label} ${formatNumber(m.count)}`).join(', ')}.`,
  };
});

const range = computed(() =>
  home.value
    ? `${home.value.monthly[0].label} → ${home.value.monthly[home.value.monthly.length - 1].label}/${vn.value.getUTCFullYear()}`
    : 'T1 → T11/2026',
);
const cloudPad = (s) => (s >= 24 ? '8px 16px' : s >= 16 ? '8px 14px' : '8px 12px');
const levels = computed(() => {
  if (!home.value) return [];
  const list = home.value.levels;
  const max = Math.max(...list.map((l) => l.median));
  return list.map((l, i) => ({
    level: l.level,
    width: `${Math.round((l.median / max) * 82)}%`,
    color: `var(${LEVEL_COLORS[i % 4]})`,
    value: `${formatDecimal(l.median, l.median % 1 ? 1 : 0)}tr`,
  }));
});
const donut = computed(() => {
  if (!home.value) return { bg: '', label: '' };
  let acc = 0;
  const stops = home.value.regions.map((r, i) => {
    acc += r.pct;
    return `var(${REGION_COLORS[i % 4]}) 0 ${acc}%`;
  });
  return {
    bg: `conic-gradient(${stops.join(',')})`,
    label: home.value.regions.map((r) => `${r.label} ${r.pct}%`).join(', '),
  };
});

function streak(months) {
  let n = 0;
  for (let i = months.length - 1; i > 0 && months[i].count > months[i - 1].count; i--) n++;
  return n;
}

async function loadHome() {
  homeError.value = null;
  try {
    const [h, monthly] = await Promise.all([
      fetchJSON('/data/home.json', { cacheKey: 'home', ttl: TTL }),
      fetchJSON('/data/monthly.json', { cacheKey: 'monthly', ttl: TTL }),
    ]);
    streakCount.value = streak(monthly.months);
    home.value = h;
  } catch (err) {
    homeError.value = failInfo(err, { file: 'data/home.json' });
  }
}

async function loadNewsBlock() {
  newsError.value = null;
  news.value = null;
  try {
    const n = await loadNews(fetchJSON);
    newsNow.value = Date.now();
    news.value = n;
  } catch (err) {
    newsError.value = failInfo(err, { title: 'Không tải được tin AI', file: 'api/news' });
  }
}

const newsNote = computed(() => {
  if (!news.value) return '\u00a0';
  return news.value.sample
    ? 'Đang hiển thị bài mẫu vì chưa kết nối được API tin tức.'
    : `Nguồn: ${news.value.label === 'GNEWS' ? 'GNews' : 'Hacker News'} · làm mới mỗi 30 phút.`;
});

onMounted(() => {
  loadHome();
  loadNewsBlock();
});
</script>

<template>
  <section class="hero">
    <div class="hero__sonar" aria-hidden="true"></div>
    <div class="wrap hero__inner">
      <div class="hero__text">
        <span class="hero__badge">● CẬP NHẬT {{ updated }}</span>
        <h1 class="dot-text hero__title">LẶN SÂU<br />THỊ TRƯỜNG IT</h1>
        <p class="hero__lead">
          Xu hướng tuyển dụng, mức lương và kỹ năng được săn đón, tổng hợp từ
          <b>{{ openJobs }} tin tuyển dụng</b> trong tháng {{ month }}.
        </p>
        <form class="hero__search" role="search" action="/viec-lam" @submit.prevent="submit">
          <label for="hq" class="sr-only">Tìm việc làm</label>
          <span class="hero__search-icon" aria-hidden="true"
            ><svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" /></svg
          ></span>
          <input
            id="hq"
            v-model="q"
            name="q"
            type="search"
            placeholder="Vị trí, kỹ năng hoặc công ty"
            autocomplete="off"
            enterkeyhint="search"
          />
          <button type="submit" class="pbtn">Tìm kiếm</button>
        </form>
        <div class="hero__popular">
          <span>Tìm nhiều:</span
          ><RouterLink :to="{ path: '/viec-lam', query: { q: 'Data Engineer' } }"
            >Data Engineer</RouterLink
          ><RouterLink :to="{ path: '/viec-lam', query: { q: 'ReactJS' } }">ReactJS</RouterLink
          ><RouterLink :to="{ path: '/viec-lam', query: { q: 'Fresher' } }">Fresher</RouterLink
          ><RouterLink :to="{ path: '/viec-lam', query: { chip: 'remote' } }">Remote</RouterLink>
        </div>
      </div>
      <div class="hero__kpis">
        <div class="kpi kpi--main lift">
          <div class="eyebrow">TIN TUYỂN DỤNG MỚI · THÁNG {{ month }}</div>
          <div class="kpi__row">
            <div class="dot-text kpi__big" data-kpi-count>
              {{ home ? home.kpi.count : '\u00a0' }}
            </div>
            <svg
              class="kpi__spark"
              width="190"
              height="70"
              viewBox="0 0 190 70"
              role="img"
              aria-label="Số tin tăng liên tục 6 tháng gần nhất"
            >
              <polyline
                fill="none"
                stroke-width="3.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                :points="sparkPoints"
              />
            </svg>
          </div>
          <div class="kpi__up">
            {{
              home
                ? `▲ ${formatDecimal(home.kpi.growthPct)}% so với tháng ${home.kpi.month - 1} (${formatNumber(home.kpi.prevCount)} tin)`
                : '\u00a0'
            }}
          </div>
        </div>
        <div class="kpi lift">
          <div class="eyebrow">LƯƠNG TRUNG VỊ</div>
          <div class="kpi__v">
            <span>{{
              home ? formatDecimal(home.salary.median, home.salary.median % 1 ? 1 : 0) : '\u00a0'
            }}</span><span class="kpi__unit"> tr/tháng</span>
          </div>
          <div class="kpi__note">
            {{
              home
                ? `${home.salary.delta >= 0 ? 'tăng' : 'giảm'} ${formatDecimal(Math.abs(home.salary.delta))} tr so với quý II`
                : '\u00a0'
            }}
          </div>
        </div>
        <div class="kpi lift">
          <div class="eyebrow">TĂNG NHANH NHẤT</div>
          <div class="kpi__v kpi__v--sm">{{ home ? home.fastest.label : '\u00a0' }}</div>
          <div class="kpi__up">{{ home ? `+${home.fastest.pct}% so với đầu năm` : '\u00a0' }}</div>
        </div>
      </div>
    </div>
  </section>

  <main id="main" class="wrap home">
    <section class="home-sec" aria-labelledby="h-tom-tat">
      <div class="section-head">
        <div>
          <div class="eyebrow">01 · TÓM TẮT NHANH</div>
          <h2 id="h-tom-tat">Thị trường tháng này trong 30 giây</h2>
        </div>
        <RouterLink class="link-more" to="/phan-tich">Mở trang Phân tích →</RouterLink>
      </div>
      <div class="sum-grid">
        <FailState v-if="homeError" :info="homeError" @retry="loadHome" />
        <template v-else>
          <article class="card sum s2 lift">
            <div class="sum__head">
              <h3>Số tin tuyển dụng tăng {{ streakCount }} tháng liên tiếp</h3>
              <span class="sum__range">{{ range }}</span>
            </div>
            <svg
              class="line-chart"
              viewBox="0 0 760 230"
              role="img"
              :aria-label="chart ? chart.label : 'Số tin tuyển dụng theo tháng năm 2026'"
            >
              <template v-if="chart">
                <defs>
                  <linearGradient id="home-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop class="stop" offset="0" stop-opacity=".35" />
                    <stop class="stop" offset="1" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <g class="grid" stroke-width="1">
                  <line v-for="y in [50, 110, 170]" :key="y" x1="0" :y1="y" x2="760" :y2="y" />
                </g>
                <g class="axis">
                  <text v-for="(t, i) in chart.ticks" :key="t" x="0" :y="44 + i * 60">
                    {{ formatNumber(t) }}
                  </text>
                </g>
                <path :d="chart.area" fill="url(#home-fill)" />
                <path
                  class="line"
                  :d="chart.line"
                  fill="none"
                  stroke-width="4"
                  stroke-linejoin="round"
                  stroke-linecap="round"
                />
                <circle class="last" :cx="chart.last.x" :cy="chart.last.y" r="7" />
                <text
                  class="last-label"
                  :x="chart.last.x - 14"
                  :y="chart.last.y - 16"
                  text-anchor="end"
                >
                  {{ formatNumber(chart.lastValue) }}
                </text>
                <g class="axis axis--x">
                  <text x="4" y="222">{{ chart.first }}</text>
                  <text :x="chart.midX" y="222">{{ chart.mid }}</text>
                  <text x="728" y="222">{{ chart.end }}</text>
                </g>
              </template>
            </svg>
          </article>
          <article class="card sum lift">
            <h3>Kỹ năng được săn đón</h3>
            <div class="cloud">
              <template v-if="home">
                <span
                  v-for="c in home.cloud"
                  :key="c.name"
                  :class="`t-${c.tone}`"
                  :style="{ fontSize: `${c.size}px`, padding: cloudPad(c.size) }"
                  >{{ c.name }}{{ c.rising ? ' ▲' : '' }}</span
                >
              </template>
            </div>
            <p class="sum__note">Cỡ chữ tỉ lệ với số tin yêu cầu kỹ năng đó.</p>
          </article>
          <article class="card sum lift">
            <h3>Lương trung vị theo cấp bậc</h3>
            <div class="levels">
              <div v-for="l in levels" :key="l.level" class="level">
                <span>{{ l.level }}</span><span
                  class="level__bar"
                  :style="{ width: l.width, background: l.color }"
                ></span
                ><b>{{ l.value }}</b>
              </div>
            </div>
            <p class="sum__note">
              {{
                home
                  ? `Senior nhận gấp ~${formatDecimal(home.seniorJuniorRatio)} lần Junior.`
                  : '\u00a0'
              }}
            </p>
          </article>
          <article class="card sum lift">
            <h3>Tin tuyển dụng theo khu vực</h3>
            <div class="donut-wrap">
              <div
                class="donut"
                role="img"
                :aria-label="donut.label || null"
                :style="{ background: donut.bg || null }"
              ></div>
              <div class="donut-legend">
                <template v-if="home">
                  <template v-for="(r, i) in home.regions" :key="r.label">
                    <span v-if="i === home.regions.length - 1" class="muted"
                      >● {{ r.label }} {{ r.pct }}% · {{ formatNumber(r.count) }} tin</span
                    >
                    <span v-else
                      ><b :style="{ color: `var(${REGION_COLORS[i]})` }">●</b> {{ r.label }}
                      <b>{{ r.pct }}%</b> · {{ formatNumber(r.count) }} tin</span
                    >
                  </template>
                </template>
              </div>
            </div>
          </article>
        </template>
      </div>
    </section>

    <section class="home-sec" aria-labelledby="h-moi-dang">
      <div class="section-head">
        <div>
          <div class="eyebrow">02 · MỚI ĐĂNG</div>
          <h2 id="h-moi-dang">Việc làm vừa cập nhật</h2>
        </div>
        <RouterLink class="link-more" to="/viec-lam"
          >Xem tất cả&nbsp;{{ openJobs }}&nbsp;tin →</RouterLink
        >
      </div>
      <div class="feat-grid">
        <template v-if="home">
          <RouterLink
            v-for="j in home.featured"
            :key="j.slug"
            class="feat lift"
            :to="{ path: '/viec-lam', query: { job: j.slug } }"
            ><span class="feat__meta"
              ><span>{{ j.level }} · {{ j.workMode }}</span
              ><span>{{ timeAgoLong(j.postedAt, now) }}</span></span
            ><b class="feat__title">{{ j.title }}</b
            ><span class="feat__co">{{ j.company }} · {{ j.address }}</span
            ><span class="feat__foot"
              ><span>{{ j.skills.join(' · ') }}</span
              ><b>{{ formatSalary(j.salaryMin, j.salaryMax) }}tr</b></span
            ></RouterLink
          >
        </template>
        <template v-else-if="!homeError">
          <div v-for="i in 3" :key="i" class="feat" aria-hidden="true">
            <span class="sk" style="height: 14px; width: 50%"></span
            ><span class="sk" style="height: 22px; width: 85%"></span
            ><span class="sk" style="height: 14px; width: 60%"></span>
          </div>
        </template>
      </div>
    </section>

    <section class="home-sec" aria-labelledby="h-tin-ai">
      <div class="section-head">
        <div>
          <div class="eyebrow">03 · TIN AI</div>
          <h2 id="h-tin-ai">Đọc nhanh tin AI hôm nay</h2>
        </div>
        <RouterLink class="link-more" to="/tin-ai">Mở trang Tin AI →</RouterLink>
      </div>
      <div class="feat-grid" data-news>
        <FailState v-if="newsError" :info="newsError" @retry="loadNewsBlock" />
        <template v-else-if="news">
          <NewsCard
            v-for="(a, i) in news.articles.slice(0, 3)"
            :key="a.id"
            :article="a"
            :index="i"
            :now="newsNow"
          />
        </template>
        <template v-else>
          <div v-for="i in 3" :key="i" class="news-card" aria-hidden="true">
            <span class="news-card__img sk" style="border-radius: 0"></span
            ><span class="news-card__body"
              ><span class="sk" style="height: 12px; width: 40%"></span
              ><span class="sk" style="height: 18px; width: 90%"></span
            ></span>
          </div>
        </template>
      </div>
      <p class="home-note" data-news-note>{{ newsNote }}</p>
    </section>

    <section class="cta">
      <div class="cta__text">
        <h2>Lương của bạn đang ở đâu so với thị trường?</h2>
        <p>Chọn mảng và số năm kinh nghiệm, ITMarket cho bạn khoảng lương tham khảo.</p>
      </div>
      <RouterLink class="pbtn cta__btn" to="/phan-tich#luong">Mở phân tích lương →</RouterLink>
    </section>
  </main>
</template>
