import { ViteSSG } from 'vite-ssg';
import App from './App.vue';
import { routes } from './routes.js';
import './shared/styles/fonts.css';
import './shared/styles/tokens.css';
import './shared/styles/base.css';

export const createApp = ViteSSG(App, {
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.hash) return { el: to.hash, behavior: 'smooth' };
    if (to.path === from.path) return false;
    return { top: 0 };
  },
});
