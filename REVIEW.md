# Rà soát bản thuần (GĐ 4.5)

Phạm vi: toàn bộ `vanilla/` và `shared/`, đối chiếu `design/screens` (1440 và 390, tối và sáng), mục 5–8 của kế hoạch và `CLAUDE.md`.

## Đã sửa

### Nghiêm trọng
- CSS nhúng trong từng trang có thể lệch với `shared/styles` nếu sửa CSS mà quên dựng lại trang. Đã chuyển bước nhúng vào `npm run sync`: mỗi trang có thẻ `<style data-inline="...">`, script đọc lại các file nguồn và ghi đè, nên sửa CSS chỉ cần chạy `npm run sync`.
- Badge "n tin" ở trang Phân tích (theme sáng) không đạt tương phản 4.5:1. Đã đổi màu chữ.

### Nên sửa
- Liên kết "Xem tất cả 1.842 tin" ở trang chủ bị dính chữ do khoảng trắng quanh thẻ số. Đã thay bằng khoảng trắng không ngắt dòng.
- LCP trang Việc làm chờ JS và dữ liệu 566 KB. Số tin và giờ cập nhật nay được điền sẵn từ `data/meta.json` khi dựng trang; JS vẫn ghi đè bằng giá trị đọc lúc chạy.
- Tiêu đề VIỆC LÀM xuống dòng khi font dự phòng rộng hơn rồi nhảy lại khi font về (CLS 0.078). Đã giữ trên một dòng.
- Tài nguyên chặn hiển thị: 4 file CSS. Đã nhúng thẳng vào trang và thêm `modulepreload` cho toàn bộ chuỗi module.
- Tin AI ở khổ dưới 760px: khung đọc cao cố định 600px nên khi tin Hacker News có tiêu đề dài (4–5 dòng), nút "Đọc bài gốc" và dòng số trang đè lên tiêu đề. Khung đọc nay cao tối thiểu 600px và giãn theo tiêu đề, phần tóm tắt luôn giữ 140px dưới chân thẻ như thiết kế. Áp dụng cho cả bản thuần và bản Vue qua CSS dùng chung.
- Code chưa qua Prettier. Đã định dạng toàn bộ JS, CSS, test và script; thêm `.prettierignore` cho bản chép và trang HTML.

### Nhỏ
- Thời gian trong danh sách Tin AI viết hoa toàn bộ, thiết kế viết thường. Đã sửa.

## Còn lại

| Mức | Vấn đề | Lý do giữ |
|---|---|---|
| Nên sửa | Firefox của Playwright không khởi chạy trên máy này (lỗi side-by-side `mozglue`), nên E2E mới xanh trên Chromium và WebKit | Lỗi môi trường Windows bản 26300, không phải lỗi trang. Chạy lại trên máy khác hoặc CI Linux |
| Nên sửa | Performance trang Việc làm 87–90 khi đo cục bộ (mục tiêu 90) | Phần lớn do 14 file font và `jobs-index.json`. Cần đo lại trên Vercel (HTTP/2, Brotli, CDN) ở GĐ 7 |
| Nhỏ | Tin AI: axe báo chip "Tất cả" bị thanh tab dưới đáy che một phần lúc mới tải ở khung 412×823 (A11y 95) | Thanh tab cố định là thiết kế; chip vẫn bấm được khi cuộn |
| Nhỏ | `canonical`, `og:url`, `sitemap.xml` dùng tên miền tạm `itmarket-nhom9.vercel.app` | Đổi khi có tên miền thật lúc deploy |
| Nhỏ | Tin từ Hacker News là tiếng Anh, chủ đề phân loại bằng từ khóa nên có bài rơi vào nhóm "AI" chung | Chưa có key GNews tiếng Việt |

## Đã kiểm
- Không có comment trong HTML, CSS, JS; không có chữ AI/Claude/generated ngoài phần mô tả tính năng Tin AI và danh sách từ khóa phân loại tin.
- Mỗi khối có skeleton, rỗng, lỗi có nút thử lại và ngoại tuyến; mọi fetch đi qua `fetcher`.
- Ngăn chi tiết: bẫy focus, Esc, Back, trả focus; tab dùng mũi tên, Home, End.
- Vùng bấm ≥ 44px; biểu đồ có `role="img"` và `aria-label`; iframe bản đồ `loading="lazy"` và kiểm tra origin khi nhận thông điệp.
- `npm run data`: validate 173/173. Vitest 49/49. Playwright 26/26 (Chromium, WebKit).
- Lighthouse mobile (trung vị 3 lần): Trang chủ 90/100/100/100, Việc làm 89/100/100/100, Phân tích 94/100/100/100, Tin AI 94/95/100/100.
