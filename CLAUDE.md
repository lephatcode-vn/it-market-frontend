# ITMarket

Website phân tích thị trường việc làm IT tại Việt Nam. Đồ án môn IE104. Chỉ frontend, dữ liệu tạo sinh.
Kế hoạch đầy đủ nằm ở `KE_HOACH_ITMarket.md`. Trước mỗi phiên, đọc mục tương ứng của giai đoạn đang làm.

## Quy tắc bắt buộc

- Không viết comment trong code (HTML, CSS, JS, Vue).
- Không nhắc tới AI, Claude hay "generated" trong code, tên file, commit message, README.
- Commit message không có dòng `Co-Authored-By` hay bất kỳ dòng ký tên nào. Tác giả commit là cấu hình `git config user.name/user.email` của chủ repo.
- Commit theo kiểu `feat: ...`, `fix: ...`, `style: ...`, `chore: ...`, `docs: ...`, viết tiếng Việt hoặc tiếng Anh ngắn gọn.
- Không commit `.env*`, key API, `node_modules`, `dist`, `.vercel`.
- Key GNews chỉ đọc qua `process.env.GNEWS_API_KEY` trong `api/news.js`.

## Cấu trúc

- `data-gen/` sinh dữ liệu (seed 2026). `npm run data` = generate → aggregate → validate.
- `tests/unit` (Vitest) và `tests/e2e` (Playwright).
- `data/` kết quả sinh, nguồn chung. `shared/` gồm map iframe, api/news.js, chart-math.js.
- `vanilla/` bản HTML + CSS + JS thuần (MPA). `vue/` bản Vue 3 + Vite (vite-ssg).
- `npm run sync` chép `data/` và `shared/` vào hai bản. Không sửa trực tiếp các bản chép.

## Thiết kế

- Nguồn sự thật: thư mục `design/` (đọc `design/README.md`). Ảnh trong `design/screens/` quyết định bố cục; giá trị CSS và dữ liệu mẫu lấy từ `design/source/`.
- Làm đúng thiết kế. Không thêm chức năng, khối hay điều khiển nào không có trong thiết kế.
- Dựng xong một màn: chụp ở 1440px và 390px, dark và light, so với ảnh thiết kế và sửa đến khi khớp.
- Theme qua `html[data-theme="dark|light"]`, token CSS ở `tokens.css`, dùng chung cho hai bản.
- Font: Lexend (tiêu đề), Be Vietnam Pro (nội dung), JetBrains Mono (số), tự host qua @fontsource.
- Breakpoint chính 760px: thanh tab dưới đáy, ngăn chi tiết dạng bottom sheet.

## Chất lượng

- Mỗi khối có trạng thái: đang tải (skeleton), rỗng, lỗi (có nút thử lại), offline.
- Mọi fetch đi qua `fetcher` (timeout, retry, abort, cache).
- Truy cập: dialog có bẫy focus và Esc, tab dùng phím mũi tên, tương phản ≥ 4.5:1, vùng bấm ≥ 44px.
- Mục tiêu Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, Best Practices 100, SEO 100.
- Unit test bằng Vitest (`npm test`), E2E bằng Playwright trên Chromium, Firefox, WebKit. Test phải xanh trước khi đóng một giai đoạn.
- Mọi con số hiển thị lấy từ `/data`, không gõ cứng; `validate.mjs` phải sạch.
- Trước khi kết thúc phiên: `git log --format=%B | grep -i -E "claude|co-authored"` phải ra rỗng.
