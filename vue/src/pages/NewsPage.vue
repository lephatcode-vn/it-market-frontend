<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import FailState from '../components/FailState.vue';
import { usePageHead } from '../composables/usePageHead.js';
import { failInfo, debounce } from '../composables/useStatus.js';
import { fetchJSON } from '../shared/lib/fetcher.js';
import { timeAgoLong } from '../shared/lib/format.js';
import { loadNews, searchArticles, safeUrl, TOPICS } from '../shared/lib/news.js';
import '../shared/styles/pages/news.css';

usePageHead({
  title: 'Tin AI hôm nay – ITMarket',
  description:
    'Đọc nhanh tin tức trí tuệ nhân tạo: mô hình ngôn ngữ, việc làm, chính sách và công cụ AI.',
  path: '/tin-ai',
});

const route = useRoute();
const router = useRouter();
const readerEl = ref(null);
const all = ref([]);
const query = ref('');
const search = ref('');
const topic = ref('Tất cả');
const currentId = ref('');
const label = ref('');
const sample = ref(false);
const loading = ref(true);
const error = ref(null);
const broken = ref({});
const note = ref('Nguồn: API tin tức bên ngoài · làm mới mỗi 30 phút · lưu tạm trên trình duyệt');

const view = computed(() => searchArticles(all.value, search.value, topic.value));
const current = computed(() => all.value.find((a) => a.id === currentId.value) || null);
const pos = computed(() => {
  const i = view.value.findIndex((a) => a.id === currentId.value);
  return i >= 0 ? `${i + 1} / ${view.value.length}` : `– / ${view.value.length}`;
});
const time = (a) => timeAgoLong(a.publishedAt, Date.now());
const heroBg = (g) =>
  `radial-gradient(circle at 75% 30%, ${g[1]}, transparent 55%), radial-gradient(circle, rgba(255,255,255,.18) 1.4px, transparent 1.8px) 0 0/9px 9px, linear-gradient(135deg, ${g[0]}, #061226)`;
const thumbBg = (g) =>
  `radial-gradient(circle at 70% 30%, ${g[1]}, transparent 60%), linear-gradient(135deg, ${g[0]}, #061226)`;
const link = computed(() => (current.value ? safeUrl(current.value.url) : null));
const lead = computed(() => current.value?.description || current.value?.content || '');
const extra = computed(() => {
  const a = current.value;
  return a && a.description && a.content && !a.sample && a.content !== a.description ? a.content : '';
});
const more = computed(() => {
  const list = view.value;
  const at = list.findIndex((a) => a.id === currentId.value);
  return [1, 2]
    .map((k) => list[(at + k + list.length) % list.length])
    .filter((x, i, arr) => x && x.id !== currentId.value && arr.indexOf(x) === i);
});
const badge = computed(() =>
  sample.value ? label.value : current.value?.source.toUpperCase() || '',
);

const applySearch = debounce(() => {
  search.value = query.value;
}, 250);
watch(query, applySearch);

watch(view, (list) => {
  if (list.length && !list.some((a) => a.id === currentId.value)) select(list[0]);
});

function select(a) {
  currentId.value = a.id;
  if (route.query.bai !== a.id) router.replace({ query: { ...route.query, bai: a.id } });
}

function step(d) {
  const list = view.value;
  if (!list.length) return;
  const i = list.findIndex((a) => a.id === currentId.value);
  const next = list[(i + d + list.length) % list.length];
  select(next);
  document
    .querySelector(`[data-id="${CSS.escape(next.id)}"]`)
    ?.scrollIntoView({ block: 'nearest' });
}

function pick(a) {
  select(a);
  if (matchMedia('(max-width: 760px)').matches)
    readerEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function reset() {
  query.value = '';
  search.value = '';
  topic.value = 'Tất cả';
}

async function load() {
  loading.value = true;
  error.value = null;
  try {
    const news = await loadNews(fetchJSON);
    all.value = news.articles;
    label.value = news.label;
    sample.value = news.sample;
    note.value = news.sample
      ? 'Đang hiển thị bài mẫu vì chưa kết nối được API tin tức · lưu tạm trên trình duyệt'
      : `Nguồn: ${news.label === 'GNEWS' ? 'GNews' : 'Hacker News'} · làm mới mỗi 30 phút · lưu tạm trên trình duyệt`;
    const want = route.query.bai;
    const first = all.value.find((a) => a.id === want) || view.value[0];
    if (first) currentId.value = first.id;
  } catch (err) {
    error.value = failInfo(err, { title: 'Không tải được tin AI', file: 'api/news' });
  }
  loading.value = false;
}

onMounted(load);
</script>

<template>
  <main id="main" class="wrap wrap--wide news">
    <h1 class="sr-only">Tin AI hôm nay</h1>
    <article ref="readerEl" class="reader" aria-live="polite" :aria-busy="!current ? 'true' : null">
      <FailState v-if="error" :info="error" @retry="load" />
      <template v-else>
        <div
          class="reader__hero"
          :style="current ? { background: heroBg(current.gradient) } : null"
        >
          <img
            v-if="current && current.image && !broken[current.id]"
            :key="current.id"
            :src="current.image"
            alt=""
            decoding="async"
            referrerpolicy="no-referrer"
            @error="broken[current.id] = true"
          />
          <span class="reader__badges"
            ><span class="reader__badge reader__badge--on"
              >ĐANG ĐỌC · <span data-topic>{{ current ? current.topic : '…' }}</span></span
            ><span
              v-show="!current || badge"
              class="reader__badge reader__badge--glass"
              data-label
              >{{ current ? badge : '…' }}</span
            ></span
          >
        </div>
        <div class="reader__body">
          <div class="reader__meta">
            <template v-if="current"
              ><b>{{ current.source }}</b
              ><span>·</span><span>{{ time(current) }}</span
              ><span>·</span><span>{{ current.readMinutes }} phút đọc</span></template
            >
            <span v-else class="sk" style="width: 240px; height: 14px"></span>
          </div>
          <h2 class="reader__title">
            <template v-if="current">{{ current.title }}</template>
            <span v-else class="sk" style="height: 30px; width: 90%"></span>
          </h2>
          <div class="reader__text">
            <template v-if="current">
              <p v-if="lead" class="reader__lead">{{ lead }}</p>
              <p v-if="extra" class="reader__extra">{{ extra }}</p>
              <div class="reader__facts">
                <span class="rfact rfact--topic">{{ current.topic }}</span
                ><span v-if="current.points != null" class="rfact"
                  >▲ {{ Number(current.points).toLocaleString('vi-VN') }} điểm</span
                ><span v-if="current.comments != null" class="rfact"
                  >{{ Number(current.comments).toLocaleString('vi-VN') }} bình luận</span
                >
              </div>
              <div v-if="more.length" class="reader__more">
                <span class="reader__more-h">ĐỌC TIẾP</span>
                <div class="reader__more-list">
                  <button
                    v-for="m in more"
                    :key="m.id"
                    type="button"
                    class="rmore"
                    @click="pick(m)"
                  >
                    <span class="rmore__thumb" :style="{ background: thumbBg(m.gradient) }" aria-hidden="true"
                      ><img
                        v-if="m.image && !broken[m.id]"
                        :src="m.image"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        referrerpolicy="no-referrer"
                        @error="broken[m.id] = true"
                    /></span>
                    <span class="rmore__body"
                      ><span class="rmore__meta">{{ m.topic }} · {{ m.source }}</span
                      ><span class="rmore__title">{{ m.title }}</span></span
                    >
                  </button>
                </div>
              </div>
            </template>
            <template v-else
              ><span class="sk" style="height: 16px; margin-bottom: 12px"></span
              ><span class="sk" style="height: 16px; width: 80%"></span
            ></template>
          </div>
          <div class="reader__foot">
            <a
              v-if="link"
              class="pbtn reader__link"
              :href="link"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="`Đọc bài gốc: ${current.title} (mở thẻ mới)`"
              >Đọc bài gốc ↗</a
            >
            <a
              v-else
              class="pbtn reader__link"
              href="#"
              data-demo="Đây là bài mẫu, chưa có trang gốc. Khi kết nối được API tin tức, nút này mở bài trên tòa soạn."
              >Đọc bài gốc ↗</a
            >
            <div class="reader__nav">
              <span class="reader__pos" data-pos>{{ current ? pos : '– / –' }}</span>
              <button
                type="button"
                class="reader__prev"
                aria-label="Bài trước"
                :disabled="view.length < 2"
                @click="step(-1)"
              >
                ←
              </button>
              <button
                type="button"
                class="reader__next"
                aria-label="Bài sau"
                :disabled="view.length < 2"
                @click="step(1)"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </template>
    </article>
    <aside class="alist" aria-label="Danh sách bài viết">
      <div class="alist__tools">
        <div class="alist__search">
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
          <label for="nq" class="sr-only">Tìm bài viết</label
          ><input
            id="nq"
            v-model="query"
            type="search"
            placeholder="Tìm trong tin AI…"
            autocomplete="off"
          />
        </div>
        <div class="alist__topics" role="group" aria-label="Chủ đề">
          <button
            v-for="t in TOPICS"
            :key="t"
            type="button"
            class="chip"
            :aria-pressed="t === topic ? 'true' : 'false'"
            @click="topic = t"
          >
            {{ t }}
          </button>
        </div>
      </div>
      <div class="alist__items">
        <template v-if="loading">
          <div v-for="i in 5" :key="i" class="it" aria-hidden="true">
            <span class="it__thumb sk"></span
            ><span class="it__body"
              ><span class="sk" style="height: 11px; width: 50%"></span
              ><span class="sk" style="height: 15px"></span
              ><span class="sk" style="height: 15px; width: 70%"></span
            ></span>
          </div>
        </template>
        <template v-else-if="!error">
          <div v-if="!view.length" class="alist__empty">
            <p>Không có bài viết phù hợp.</p>
            <button type="button" class="btn btn--outline" @click="reset">Xóa tìm kiếm</button>
          </div>
          <button
            v-for="a in view"
            :key="a.id"
            type="button"
            class="it"
            :data-id="a.id"
            :aria-current="a.id === currentId ? 'true' : 'false'"
            @click="pick(a)"
          >
            <span class="it__thumb" :style="{ background: thumbBg(a.gradient) }" aria-hidden="true"
              ><img
                v-if="a.image && !broken[a.id]"
                :src="a.image"
                alt=""
                loading="lazy"
                decoding="async"
                referrerpolicy="no-referrer"
                @error="broken[a.id] = true" /></span
            ><span class="it__body"
              ><span class="it__meta">{{ a.topic }} · {{ time(a) }}</span
              ><span class="it__title">{{ a.title }}</span
              ><span class="it__src">{{ a.source }}</span></span
            >
          </button>
        </template>
      </div>
      <p class="alist__note">{{ note }}</p>
    </aside>
  </main>
</template>
