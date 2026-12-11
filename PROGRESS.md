# ITMarket — Theo dõi tiến độ

Đồ án IE104, Nhóm 9. Lộ trình theo mục 10 của `KE_HOACH_ITMarket.md`.
Trạng thái: ⬜ Chưa làm · 🟨 Đang làm · ✅ Xong · ⛔ Bị chặn

## Tổng quan

| GĐ | Việc | Model | Trạng thái | Bắt đầu | Xong | Ghi chú |
|---|---|---|---|---|---|---|
| 0 | Khởi tạo repo, design/, Vitest + Playwright, cấu hình Git | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | Commit cục bộ, chưa push (chờ link repo) |
| 1 | Dữ liệu tạo sinh + unit test dữ liệu | Opus | ✅ | 11/12/2026 | 11/12/2026 | validate 173/173, 13 unit test xanh |
| 2 | Nền móng bản thuần | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | Token, font tự host, fetcher (8 test), theme, toast, trạng thái, 404, icon/OG |
| 3a | Trang Việc làm + ngăn chi tiết | Sonnet | ⬜ | | | |
| 3b | Trang Phân tích + map/ | Sonnet | ⬜ | | | |
| 3c | Trang chủ + Tin AI + api/news.js | Sonnet | ⬜ | | | |
| 4 | E2E 3 trình duyệt + Lighthouse bản thuần | Sonnet | ⬜ | | | |
| 4.5 | Rà soát bản thuần | Opus | ⬜ | | | |
| 5 | Bản Vue | Opus | ⬜ | | | |
| 6 | README, dọn code, tag v1.0, push | Sonnet | ⬜ | | | |
| 7 | Deploy 2 project Vercel + Lighthouse | Sonnet | ⬜ | | | |

## Tiêu chí "Xong khi" từng giai đoạn

### GĐ 0 — Khởi tạo
- [x] Chép `CLAUDE.md`, `KE_HOACH_ITMarket.md` ra gốc repo; giải nén `design.zip` thành `design/`
- [x] `Kế hoạch thực hiện/` nằm trong `.gitignore`
- [x] Cấu trúc thư mục đúng mục 9
- [x] Cài Vitest và Playwright (kèm trình duyệt Chromium, Firefox, WebKit)
- [x] `.claude/settings.json` tắt dòng đồng tác giả; `.gitignore` đủ (`.env*`, `node_modules`, `dist`, `.vercel`)
- [x] Commit đầu tiên (cục bộ, chưa push)
- [x] `git log --format=%B | grep -i -E "claude|co-authored"` ra rỗng

### GĐ 1 — Dữ liệu tạo sinh
- [ ] `npm run data` (generate → aggregate → validate) chạy sạch
- [ ] `validate.mjs` khớp mọi con số mục 3.3
- [ ] Unit test dữ liệu xanh

### GĐ 2 — Nền móng bản thuần
- [ ] Test fetcher xanh
- [ ] Đổi theme không nháy
- [ ] Trang 404 giống ảnh thiết kế (1440 / 390, dark / light)

### GĐ 3a — Trang Việc làm
- [ ] Giống ảnh ở 1440 và 390, dark và light
- [ ] Test lọc xanh

### GĐ 3b — Trang Phân tích + map/
- [ ] Giống ảnh ở 1440 và 390, dark và light
- [ ] Test logic liên quan xanh

### GĐ 3c — Trang chủ + Tin AI
- [ ] Giống ảnh ở 1440 và 390, dark và light
- [ ] Tắt mạng vẫn hiện bài mẫu
- [ ] Test logic liên quan xanh

### GĐ 4 — E2E + Lighthouse
- [ ] E2E xanh trên Chromium, Firefox, WebKit
- [ ] Lighthouse mobile đạt mục 7.3 (Perf ≥ 90, A11y ≥ 95, BP 100, SEO 100)

### GĐ 4.5 — Rà soát bản thuần
- [ ] `REVIEW.md` liệt kê lỗi đã sửa và còn lại
- [ ] Test xanh
- [ ] Lighthouse vẫn đạt

### GĐ 5 — Bản Vue
- [ ] Giao diện và hành vi giống bản thuần
- [ ] E2E chạy cho bản Vue xanh

### GĐ 6 — Đóng gói
- [ ] README (ảnh chụp, cách chạy, giải thích dữ liệu)
- [ ] Tag v1.0, push GitHub
- [ ] `git log` sạch dòng đồng tác giả

### GĐ 7 — Deploy
- [ ] 2 project Vercel (Root Directory `vanilla` và `vue`), có `GNEWS_API_KEY`
- [ ] 2 link `.vercel.app` chạy
- [ ] Lighthouse đạt trên cả 2 link

## Nhật ký kiểm tra

### 11/12/2026 — Kiểm tra sẵn sàng trước GĐ 0

| Mục | Kết quả |
|---|---|
| Git | ✅ 2.55.0, đã đặt `user.name` và `user.email` |
| Node / npm | ✅ Node v26.13.1, npm 11.20.0 |
| Tương thích | ✅ Vitest 5.1.2 hỗ trợ Node ≥ 26; Playwright 1.66.0 cần Node ≥ 20 |
| Mạng | ✅ npm registry và github.com truy cập được |
| `design.zip` | ✅ Đọc được: 29 ảnh, 6 file `.dc.html`, `design/README.md` |
| Ổ C trống | ✅ ~31 GB |
| VS Code | ✅ 1.148.0 |
| Trình duyệt Playwright | ⬜ Chưa cài, sẽ cài trong GĐ 0 |
| GitHub CLI / Vercel CLI | ➖ Không có, không bắt buộc |
| Repo Git cục bộ | ⬜ Chưa khởi tạo (làm trong GĐ 0) |
| Repo GitHub remote | ⛔ Chưa có link |

Kết luận: đủ điều kiện chạy GĐ 0. Chỉ cần link repo GitHub (public) để hoàn tất bước push commit đầu tiên.

## Vướng mắc đang mở

- [ ] Tạo repo GitHub public và gửi link

## Ghi chú GĐ 2
- Khung nội dung rộng 1280px cộng lề 32px (thiết kế dùng max-width 1280 không tính lề), bản rộng 1360px cho Việc làm, Phân tích, Tin AI.
- Trang trạng thái `/trang-thai` là trang minh họa theo ảnh thiết kế số 5, gắn noindex và chặn trong robots.txt.
- Theme đặt bằng script nội tuyến trong `<head>` trước CSS để không nháy; lưu ở localStorage `itm-theme`, mặc định dark.
- Tên miền canonical tạm là `itmarket-nhom9.vercel.app`, cần đổi khi deploy thật.
- Bản chép của `data/` và `shared/` được commit để thư mục `vanilla/` và `vue/` tự đứng được khi deploy.
