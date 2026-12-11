<script setup>
import { computed, ref } from 'vue';
import { timeAgoLong } from '../shared/lib/format.js';

const SPOTS = ['30% 30%', '70% 40%', '50% 80%'];
const TONES = ['--pr', '--ac', '--pr2'];
const props = defineProps({
  article: { type: Object, required: true },
  index: { type: Number, default: 0 },
  now: { type: Number, required: true },
});
const broken = ref(false);
const bg = computed(
  () =>
    `radial-gradient(circle at ${SPOTS[props.index % 3]}, var(${TONES[props.index % 3]}), transparent 60%), var(--s3)`,
);
const time = computed(() => timeAgoLong(props.article.publishedAt, props.now).toUpperCase());
</script>

<template>
  <RouterLink class="news-card lift" :to="{ path: '/tin-ai', query: { bai: article.id } }"
    ><span class="news-card__img" :style="{ background: bg }"
      ><img
        v-if="article.image && !broken"
        :src="article.image"
        alt=""
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
        @error="broken = true" /></span
    ><span class="news-card__body"
      ><span class="news-card__meta">{{ article.topic }} · {{ time }}</span
      ><b class="news-card__title">{{ article.title }}</b></span
    ></RouterLink
  >
</template>
