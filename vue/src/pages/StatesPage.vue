<script setup>
import ThemeToggle from '../components/ThemeToggle.vue';
import { usePageHead } from '../composables/usePageHead.js';
import '../shared/styles/pages/states.css';

usePageHead({
  title: 'Trạng thái giao diện – ITMarket',
  description:
    'Bộ trạng thái giao diện của ITMarket: nút, khung chờ, trang tải, lỗi, ngoại tuyến và thông báo.',
  path: '/trang-thai',
  robots: 'noindex',
});
</script>

<template>
  <header class="wrap st-header">
    <div>
      <div class="eyebrow eyebrow--sm">ITMARKET · UI STATES</div>
      <h1>Trạng thái giao diện</h1>
    </div>
    <span class="st-header__meta">Nút · Skeleton · Loading · Lỗi · Thông báo</span>
    <ThemeToggle />
  </header>
  <main id="main" class="wrap st-main">
    <section class="st-sec" aria-labelledby="st-btn">
      <div>
        <div class="eyebrow">01 · NÚT</div>
        <h2 id="st-btn">6 trạng thái của nút</h2>
      </div>
      <div class="st-matrix-wrap">
        <div class="st-matrix">
          <span></span><span class="st-col">MẶC ĐỊNH</span><span class="st-col">HOVER</span
          ><span class="st-col">NHẤN</span><span class="st-col">FOCUS</span
          ><span class="st-col">VÔ HIỆU</span><span class="st-col">ĐANG TẢI</span>
          <span class="st-row">Chính</span>
          <span><button type="button" class="btn btn--primary">Áp dụng</button></span>
          <span><button type="button" class="btn btn--primary is-hover">Áp dụng</button></span>
          <span><button type="button" class="btn btn--primary is-active">Áp dụng</button></span>
          <span><button type="button" class="btn btn--primary is-focus">Áp dụng</button></span>
          <span><button type="button" class="btn btn--primary" disabled>Áp dụng</button></span>
          <span
            ><button type="button" class="btn btn--primary" aria-busy="true">
              <svg
                class="spin"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg
              >Đang lọc…
            </button></span
          >
          <span class="st-row">Viền</span>
          <span><button type="button" class="btn btn--outline">Áp dụng</button></span>
          <span><button type="button" class="btn btn--outline is-hover">Áp dụng</button></span>
          <span><button type="button" class="btn btn--outline is-active">Áp dụng</button></span>
          <span><button type="button" class="btn btn--outline is-focus">Áp dụng</button></span>
          <span><button type="button" class="btn btn--outline" disabled>Áp dụng</button></span>
          <span
            ><button type="button" class="btn btn--outline" aria-busy="true">
              <svg
                class="spin"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg
              >Đang lọc…
            </button></span
          >
          <span class="st-row">Tonal</span>
          <span><button type="button" class="btn btn--tonal">Áp dụng</button></span>
          <span><button type="button" class="btn btn--tonal is-hover">Áp dụng</button></span>
          <span><button type="button" class="btn btn--tonal is-active">Áp dụng</button></span>
          <span><button type="button" class="btn btn--tonal is-focus">Áp dụng</button></span>
          <span><button type="button" class="btn btn--tonal" disabled>Áp dụng</button></span>
          <span
            ><button type="button" class="btn btn--tonal" aria-busy="true">
              <svg
                class="spin"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg
              >Đang lọc…
            </button></span
          >
        </div>
      </div>
      <div class="st-notes">
        <div class="st-note">
          <b>Hover</b><br /><span>sáng hơn 8%, bóng phát sáng · 150ms</span>
        </div>
        <div class="st-note"><b>Nhấn</b><br /><span>thu nhỏ còn 97%, tối hơn 8% · 100ms</span></div>
        <div class="st-note">
          <b>Focus</b><br /><span>vòng 2px màu ngọc, cách 3px · chỉ khi dùng bàn phím</span>
        </div>
        <div class="st-note">
          <b>Vô hiệu</b><br /><span>độ mờ 40%, con trỏ cấm, không bóng</span>
        </div>
        <div class="st-note">
          <b>Đang tải</b><br /><span>vòng quay + chữ “Đang…”, khóa bấm lại</span>
        </div>
        <div class="st-note st-note--live">
          <b>Thử trực tiếp</b
          ><button type="button" class="btn btn--primary" data-live>Di chuột, bấm, Tab</button>
        </div>
      </div>
    </section>

    <section class="st-sec" aria-labelledby="st-sk">
      <div>
        <div class="eyebrow">02 · SKELETON</div>
        <h2 id="st-sk">Khung chờ khi dữ liệu đang tải</h2>
      </div>
      <div class="st-sk-grid">
        <div class="st-sk">
          <div aria-hidden="true" class="st-sk__body">
            <div class="st-sk__row">
              <span class="sk" style="width: 30px; height: 30px; border-radius: 10px"></span
              ><span class="sk" style="width: 110px; height: 12px"></span>
            </div>
            <span class="sk" style="width: 85%; height: 20px"></span
            ><span class="sk" style="width: 60%; height: 20px"></span>
            <div class="st-sk__row">
              <span class="sk" style="width: 64px; height: 24px; border-radius: 999px"></span
              ><span class="sk" style="width: 64px; height: 24px; border-radius: 999px"></span
              ><span class="sk" style="width: 64px; height: 24px; border-radius: 999px"></span>
            </div>
            <div class="st-sk__foot">
              <span class="sk" style="width: 120px; height: 12px"></span
              ><span class="sk" style="width: 70px; height: 16px"></span>
            </div>
          </div>
          <span class="st-sk__label">Thẻ việc làm</span>
        </div>
        <div class="st-sk">
          <div aria-hidden="true" class="st-sk__body">
            <span class="sk" style="width: 140px; height: 12px"></span
            ><span class="sk" style="width: 180px; height: 56px; border-radius: 12px"></span
            ><span class="sk" style="width: 160px; height: 14px"></span
            ><span
              class="sk"
              style="width: 100%; height: 84px; border-radius: 12px; margin-top: 6px"
            ></span>
          </div>
          <span class="st-sk__label">Thẻ KPI + biểu đồ nhỏ</span>
        </div>
        <div class="st-sk">
          <div aria-hidden="true" class="st-sk__body">
            <span class="sk" style="width: 200px; height: 16px"></span>
            <div class="st-sk__bars">
              <span class="sk" style="height: 30%"></span
              ><span class="sk" style="height: 45%"></span
              ><span class="sk" style="height: 60%"></span
              ><span class="sk" style="height: 75%"></span
              ><span class="sk" style="height: 90%"></span>
            </div>
          </div>
          <span class="st-sk__label">Biểu đồ cột</span>
        </div>
        <div class="st-sk">
          <div aria-hidden="true" class="st-sk__body">
            <div class="st-sk__item">
              <span class="sk" style="width: 64px; height: 64px; border-radius: 12px"></span
              ><span class="st-sk__lines"
                ><span class="sk" style="width: 80px; height: 10px"></span
                ><span class="sk" style="width: 100%; height: 14px"></span
                ><span class="sk" style="width: 70%; height: 14px"></span
              ></span>
            </div>
            <div class="st-sk__item">
              <span class="sk" style="width: 64px; height: 64px; border-radius: 12px"></span
              ><span class="st-sk__lines"
                ><span class="sk" style="width: 80px; height: 10px"></span
                ><span class="sk" style="width: 100%; height: 14px"></span
                ><span class="sk" style="width: 60%; height: 14px"></span
              ></span>
            </div>
          </div>
          <span class="st-sk__label">Danh sách tin AI</span>
        </div>
      </div>
    </section>

    <section class="st-sec" aria-labelledby="st-full">
      <div>
        <div class="eyebrow">03 · TRANG LOADING &amp; TRANG LỖI</div>
        <h2 id="st-full">Màn hình toàn trang</h2>
      </div>
      <div class="st-full-grid">
        <div class="state st-panel st-loading" role="status">
          <span class="state__tag">LOADING · LẦN ĐẦU MỞ TRANG</span>
          <span class="st-loading__logo pulse" aria-hidden="true">IT</span>
          <div class="dot-text st-loading__text">ĐANG LẶN…</div>
          <div class="st-loading__track"><span class="st-loading__bar"></span></div>
          <span class="st-loading__msg">Đang tải 1.842 tin tuyển dụng…</span>
        </div>
        <div class="state st-panel">
          <span class="state__tag">404 · KHÔNG TÌM THẤY TRANG</span>
          <div class="dot-text nf__code" aria-hidden="true">404</div>
          <h3>Trang này đã chìm xuống đáy biển</h3>
          <p>Đường dẫn có thể đã bị đổi hoặc tin tuyển dụng đã hết hạn.</p>
          <div class="state__actions">
            <a class="btn btn--primary" href="/">Về trang chủ</a
            ><a class="btn btn--outline" href="/viec-lam">Tìm việc làm</a>
          </div>
        </div>
        <div class="state st-panel" role="alert">
          <span class="state__tag">LỖI TẢI DỮ LIỆU</span>
          <span class="state__icon state__icon--err"
            ><svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M12 8v5M12 16.5v.5" />
              <path
                d="M10.3 3.9 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
              /></svg
          ></span>
          <h3>Không tải được dữ liệu thị trường</h3>
          <p>Tệp <code>data/jobs.json</code> không phản hồi. Hãy thử lại sau ít phút.</p>
          <div class="state__actions">
            <button
              type="button"
              class="btn btn--primary"
              data-demo="Đây là trang minh họa trạng thái lỗi."
            >
              Thử lại</button
            ><button
              type="button"
              class="btn btn--outline"
              data-demo="Cảm ơn bạn, lỗi đã được ghi nhận."
            >
              Báo lỗi
            </button>
          </div>
          <span class="state__code">Mã lỗi: FETCH_FAILED · 06:02</span>
        </div>
        <div class="state st-panel" role="alert">
          <span class="state__tag">MẤT KẾT NỐI</span>
          <span class="state__icon"
            ><svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
              <path d="M12 19.5h.01M3 3l18 18" /></svg
          ></span>
          <h3>Bạn đang ngoại tuyến</h3>
          <p>
            Dữ liệu đang hiển thị được lưu từ lần truy cập trước (06:00). Tin AI cần kết nối mạng để
            cập nhật.
          </p>
          <button
            type="button"
            class="btn btn--primary"
            data-demo="Đây là trang minh họa trạng thái ngoại tuyến."
          >
            Kết nối lại
          </button>
        </div>
      </div>
      <div class="empty">
        <span class="empty__icon"
          ><svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5M8.5 11h5" /></svg
        ></span>
        <div class="empty__body">
          <div class="state__tag-inline">TRẠNG THÁI RỖNG · KẾT QUẢ LỌC</div>
          <h3>Không có việc làm khớp bộ lọc</h3>
          <p>
            Thử bỏ bớt điều kiện <b>“Senior”</b> và <b>“Lương ≥ 25tr”</b>, hoặc mở rộng sang thành
            phố khác.
          </p>
        </div>
        <a class="btn btn--primary" href="/viec-lam">Xóa bộ lọc</a>
      </div>
    </section>

    <section class="st-sec" aria-labelledby="st-toast">
      <div>
        <div class="eyebrow">04 · THÔNG BÁO</div>
        <h2 id="st-toast">Thông báo nhanh (toast)</h2>
      </div>
      <div class="st-toasts">
        <div class="toast toast--ok" role="status">
          <span class="toast__icon" aria-hidden="true">✓</span
          ><span
            ><b>Đã lưu tin</b><br /><span class="toast__text"
              >Senior Data Engineer · Mekong Data Lab</span
            ></span
          >
        </div>
        <div class="toast toast--info" role="status">
          <span class="toast__icon" aria-hidden="true">i</span
          ><span
            ><b>Dữ liệu mới</b><br /><span class="toast__text"
              >Đã cập nhật 46 tin lúc 06:00</span
            ></span
          >
        </div>
        <div class="toast toast--warn" role="status">
          <span class="toast__icon" aria-hidden="true">!</span
          ><span
            ><b>Sắp hết lượt gọi API</b><br /><span class="toast__text"
              >Tin AI sẽ dùng bản lưu tạm</span
            ></span
          >
        </div>
        <div class="toast toast--err" role="status">
          <span class="toast__icon" aria-hidden="true">✕</span
          ><span
            ><b>Không tải được tin AI</b><br /><span class="toast__text"
              >Thử lại sau 1 phút</span
            ></span
          >
        </div>
      </div>
    </section>
  </main>
</template>
