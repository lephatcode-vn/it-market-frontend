# design/ — Bản thiết kế ITMarket "Deep Ocean"

Thư mục này là nguồn sự thật về giao diện. Code phải giống ảnh trong `screens/`, lấy giá trị chính xác (màu, cỡ chữ, khoảng cách, bo góc) từ `source/`.
Thư mục này không được deploy.

## screens/ — ảnh chụp từng màn

| Nhóm | File | Kích thước khung |
|---|---|---|
| Design system | `00-design-system.png` | 1400 |
| Desktop dark | `desktop-dark-1..5-*.png` (Trang chủ, Việc làm, Phân tích, Tin AI, Trạng thái) | 1440 |
| Desktop light | `desktop-light-1..5-*.png` | 1440 |
| Mobile dark / light | `mobile-{dark,light}-1..4-*.png`, `-2b-ngan-chi-tiet` là bottom sheet | 390 |
| Ngăn chi tiết desktop | `drawer-desktop-1..4-*.png` (4 tab: Tổng quan, Yêu cầu, Lương & phúc lợi, Công ty) | 1440 |
| Ngăn chi tiết mobile | `drawer-mobile-light-1..4-*.png` | 390 |

Chữ chấm trong ảnh là hiệu ứng CSS (xem `.dotw` trong source), không phải ảnh.
Hàng tab trong ảnh ngăn chi tiết mobile có thể hơi cắt chữ do cách chụp; khi code, tab hiển thị đủ chữ và cuộn ngang được.

## source/ — mã nguồn thiết kế

Mỗi file `O_*.dc.html` là một màn desktop. Đây là mẫu tham khảo, không chạy được trực tiếp. Cách đọc:

- `<helmet>` chứa link font và CSS dùng chung của màn (class `.dotw`, `.pbtn`, media query `@media (max-width:760px)`).
- Phần HTML dùng style inline với biến CSS `var(--bg)`, `var(--pr)`… Đây là giá trị cần chép sang CSS thật.
- `{{ten}}` là chỗ điền dữ liệu, `<sc-for list="{{x}}" as="y">` là vòng lặp, `<sc-if value="{{x}}">` là điều kiện.
- Script `class Component` ở cuối file chứa:
  - hai bảng token `D` (dark) và `L` (light);
  - dữ liệu mẫu đang hiển thị (8 tin việc làm, 7 bài tin, top kỹ năng…);
  - logic tương tác (chọn lĩnh vực, đổi tab, mở và đóng ngăn chi tiết).
- Bản mobile không có file riêng: chính các file này có khối `@media (max-width:760px)` (thanh tab dưới đáy `.mtab`, ngăn chi tiết `.drawer` thành bottom sheet).

| File | Màn |
|---|---|
| `O_DesignSystem.dc.html` | Token dark/light, thành phần mẫu |
| `O_TrangChu.dc.html` | Trang chủ |
| `O_ViecLam.dc.html` | Việc làm + ngăn chi tiết 4 tab |
| `O_PhanTich.dc.html` | Phân tích: lương, kỹ năng, khu vực |
| `O_TinAI.dc.html` | Tin AI: khung đọc + danh sách |
| `O_TrangThai.dc.html` | Nút 6 trạng thái, skeleton, loading, 404, lỗi, offline, rỗng, toast |
