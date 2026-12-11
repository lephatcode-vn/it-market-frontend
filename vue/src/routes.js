export const routes = [
  {
    path: '/',
    component: () => import('./pages/HomePage.vue'),
    meta: { layout: { nav: 'home', wide: false, cta: true, glow: true, footer: true } },
  },
  {
    path: '/viec-lam',
    component: () => import('./pages/JobsPage.vue'),
    meta: { layout: { nav: 'jobs' } },
  },
  {
    path: '/phan-tich',
    component: () => import('./pages/AnalysisPage.vue'),
    meta: { layout: { nav: 'analysis' } },
  },
  {
    path: '/tin-ai',
    component: () => import('./pages/NewsPage.vue'),
    meta: { layout: { nav: 'news', mark: 'TIN AI' } },
  },
  {
    path: '/trang-thai',
    component: () => import('./pages/StatesPage.vue'),
    meta: { layout: { noHeader: true, noTabs: true } },
  },
  {
    path: '/404',
    component: () => import('./pages/NotFoundPage.vue'),
    meta: { layout: { wide: false, cta: true, glow: true } },
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('./pages/NotFoundPage.vue'),
    meta: { layout: { wide: false, cta: true, glow: true } },
  },
];
