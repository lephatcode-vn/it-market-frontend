import { useHead } from '@unhead/vue';

export const SITE = 'https://itmarket-nhom9.vercel.app';

export function usePageHead({ title, description, path, robots, jsonld }) {
  const url = SITE + path;
  const meta = [
    { name: 'description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:locale', content: 'vi_VN' },
    { property: 'og:site_name', content: 'ITMarket' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: `${SITE}/og.png` },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: `${SITE}/og.png` },
  ];
  if (robots) meta.push({ name: 'robots', content: robots });
  useHead({
    title,
    meta,
    link: [{ rel: 'canonical', href: url }],
    script: jsonld ? [{ type: 'application/ld+json', innerHTML: JSON.stringify(jsonld) }] : [],
  });
}
