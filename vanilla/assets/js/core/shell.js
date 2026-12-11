import { initTheme } from './theme.js';
import { toast } from './toast.js';
import { initSpatialNav } from '/lib/spatial-nav.js';

export function initShell() {
  initTheme();
  initSpatialNav();
  document.addEventListener('click', (e) => {
    const demo = e.target.closest('[data-demo]');
    if (!demo) return;
    e.preventDefault();
    toast({
      kind: 'info',
      title: 'Dữ liệu minh họa',
      text: demo.dataset.demo || 'Tin tuyển dụng trong ITMarket là dữ liệu tạo sinh.',
    });
  });
  window.addEventListener('offline', () =>
    toast({
      kind: 'warn',
      title: 'Mất kết nối mạng',
      text: 'Dữ liệu đang hiển thị là bản đã tải trước đó',
    }),
  );
  window.addEventListener('online', () => toast({ kind: 'ok', title: 'Đã kết nối lại' }));
}
