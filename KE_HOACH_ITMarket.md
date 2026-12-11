# ITMarket — Kế hoạch triển khai code (bản 2)

Đồ án môn Internet và Công nghệ Web (IE104), Nhóm 9.
Website phân tích thị trường việc làm IT tại Việt Nam. Chỉ có frontend, dùng dữ liệu tạo sinh.
Bản 2 — 11/12/2026. Thay đổi so với bản 1:
- Làm **đúng theo thiết kế**, bỏ mọi chức năng ngoài thiết kế.
- Sửa số liệu để khớp thiết kế.
- Thêm thư mục `design/` làm nguồn sự thật cho giao diện.
- Thêm unit test, favicon, manifest, prompt mẫu cho từng giai đoạn.
- Phân công model: dữ liệu bằng Opus; bản thuần viết bằng Sonnet rồi Opus rà soát; bản Vue bằng Opus.

---

## 0. Cách dùng tài liệu này

| Khung | Vai trò |
|---|---|
| **Claude Code** | Viết code trong repo, chạy script, test, commit, deploy. Đọc file này, `CLAUDE.md` và thư mục `design/`. |
| **Chat thông tin** | Trả lời thắc mắc, rà soát kết quả, viết báo cáo và slide. |

Phân công model trong Claude Code (đổi bằng lệnh `/model`):

| Phần việc | Model | Lý do |
|---|---|---|
| Khởi tạo repo, đóng gói, deploy (GĐ 0, 6, 7) | Sonnet | Việc đơn giản, tiết kiệm hạn mức |
| **Dữ liệu tạo sinh (GĐ 1)** | **Opus** | Phải khớp hàng chục con số cùng lúc, sai là kéo theo mọi trang |
| **Bản thuần (GĐ 2–4)** | **Sonnet viết → Opus rà soát (GĐ 4.5)** | Sonnet đủ cho HTML/CSS/JS khi có thiết kế chi tiết; Opus đọc lại toàn bộ để bắt lỗi trước khi làm bản Vue |
| **Bản Vue (GĐ 5)** | **Opus** | Chuyển kiến trúc sang component, router, prerender; cần giữ giống hệt bản thuần |
| Kẹt một lỗi quá 2 lần sửa | Opus | |

Quy tắc chung:
- Mỗi giai đoạn ở mục 10 chạy bằng **một prompt** có sẵn ở Phụ lục A.
- Claude Code làm hết giai đoạn, tự kiểm tra theo mục "Xong khi", rồi dừng lại báo cáo. Bạn xem kết quả rồi mới mở giai đoạn tiếp theo.
- **Nguồn sự thật về giao diện là thư mục `design/` trong repo**:
  - `design/screens/` có 29 ảnh chụp mọi màn: dark, light, mobile, ngăn chi tiết.
  - `design/source/` có 6 file mã nguồn thiết kế, chứa đúng giá trị CSS và dữ liệu mẫu.
  - `design/README.md` giải thích cách đọc hai thư mục trên.
- Nguyên tắc: **cái gì có trong thiết kế thì làm, cái gì không có thì không thêm.** Chỗ nào thiết kế chỉ có khung giữ chỗ thì làm cho chạy thật, nhưng giữ nguyên bố cục.

---

## 1. Phạm vi

### 1.1 Hai bản code cùng một giao diện

| | Bản A — Thuần | Bản B — Vue |
|---|---|---|
| Công nghệ | HTML + CSS + JavaScript (ES modules), không framework | Vue 3 + Vite + Vue Router, Composition API |
| Kiểu trang | Nhiều trang HTML (MPA) | SPA, prerender từng route thành HTML tĩnh (vite-ssg) |
| Build | Không cần | `vite build` |
| Thư mục | `/vanilla` | `/vue` |

Hai bản dùng chung: dữ liệu trong `/data`, trang bản đồ `map/`, hàm serverless `api/news.js`, token màu, logic thuần (fetcher, lọc, tính biểu đồ).

### 1.2 Các trang và nội dung (theo thiết kế)

| Trang | Đường dẫn | Nội dung |
|---|---|---|
| Trang chủ | `/` | Header; hero chữ chấm "LẶN SÂU / THỊ TRƯỜNG IT", badge cập nhật, ô tìm kiếm, chip "Tìm nhiều"; KPI (1842 chữ chấm + sparkline, lương trung vị, tăng nhanh nhất); 01 Tóm tắt (biểu đồ T1→T11/2026, mây kỹ năng, lương theo cấp bậc, donut khu vực); 02 Việc làm vừa cập nhật (3 thẻ); 03 Tin AI (3 bài); CTA; footer |
| Việc làm | `/viec-lam` | Tiêu đề chữ chấm, sắp xếp; ô tìm + chọn thành phố + nút Tìm kiếm; chip lọc (Data, AI/ML, Frontend, Backend, Junior, Senior, Remote, Lương ≥ 25tr) + Xóa bộ lọc; dòng đếm kết quả; lưới 2 cột **8 thẻ/trang**; phân trang; **ngăn chi tiết** 4 tab |
| Phân tích | `/phan-tich` | Tiêu đề chữ chấm + 3 nút nhảy mục; ① Lương theo năm kinh nghiệm (6 lĩnh vực, 7 mốc, cột trung vị + dải 25–75%, 3 ô số, nhận xét tự động); ② Top 8 kỹ năng + kỹ năng hay đi cùng nhau; ③ Bản đồ trong iframe + 4 ô tỉ lệ khu vực |
| Tin AI | `/tin-ai` | Khung đọc bài lớn mờ dần, nút ← → và vị trí; danh sách bài có ô tìm và chip chủ đề |
| 404, lỗi, loading | | Theo `desktop-*-5-trang-thai.png` |
| Bản đồ | `/map/` | Trang độc lập, chỉ để nhúng iframe |

### 1.3 Ngoài phạm vi

Không có backend hay cơ sở dữ liệu thật, không đăng nhập, không ứng tuyển thật. Không thêm chức năng ngoài thiết kế: không có công tắc trục lương, bộ lọc thời gian, thanh trượt hay bộ lọc trên bản đồ, sparkline kỹ năng.

Nút "Ứng tuyển tại trang gốc" và nút lưu tin hiện toast "Dữ liệu minh họa".

---

## 2. Thư mục `design/` (đưa vào repo ở Giai đoạn 0)

Lý do: canvas thiết kế trên Claude là trang riêng tư, phải đăng nhập mới xem được. Claude Code chỉ đọc được file nằm trong repo, nên cần chép thiết kế vào repo.

```
design/
  README.md        cách đọc ảnh và mã nguồn thiết kế
  screens/         29 ảnh PNG, chụp đúng kích thước 1440 / 1400 / 390
  source/          O_DesignSystem, O_TrangChu, O_ViecLam, O_PhanTich, O_TinAI, O_TrangThai (.dc.html)
```

Cách Claude Code dùng thư mục này khi dựng một màn:
1. Mở ảnh màn đó trong `screens/` để biết bố cục.
2. Mở file tương ứng trong `source/`, chép giá trị inline style (màu qua biến, cỡ chữ, padding, bo góc, bóng) sang CSS thật.
3. Lấy dữ liệu mẫu trong script của file làm bản ghi cố định trong bộ dữ liệu (mục 3.5).
4. Dựng xong thì chụp màn hình ở 1440px và 390px, so với ảnh gốc. Lệch chỗ nào thì sửa.

`design/` không deploy, vì Vercel chỉ build thư mục `vanilla/` hoặc `vue/`.

---

## 3. Dữ liệu tạo sinh

### 3.1 Nguyên tắc

- Khoảng thời gian **12/2024 → 06:00 ngày 26/11/2026**, đúng mốc "cập nhật" trong thiết kế.
- Có câu chuyện rõ ràng nhưng có nhiễu tự nhiên. Script dùng **seed cố định 2026**, chạy lại ra y như cũ.
- Tên công ty, người, đường dẫn đều hư cấu. Footer ghi "Số liệu thị trường là dữ liệu tạo sinh phục vụ học tập; tên công ty là hư cấu" (đúng câu trong thiết kế).
- **Mọi con số xuất hiện trong thiết kế phải khớp tuyệt đối.** `validate.mjs` kiểm tra từng con số ở mục 3.3; lệch là dừng.

### 3.2 Định nghĩa thống nhất (sửa lỗi số liệu của bản 1)

- **"Tin tháng 11/2026"** là tin đăng từ 01/11 đến 26/11/2026, tức tháng đang diễn ra tính tới mốc cập nhật. Có đúng **1.842** tin.
- **"Tin đang mở"** là tin còn hạn tại mốc cập nhật. Quy ước mọi tin có hạn 30 ngày, và tin tháng 10 đều đã hết hạn trước 26/11. Vì vậy tin đang mở cũng đúng là **1.842** tin tháng 11. Trang Việc làm, KPI trang chủ và tiêu đề trang Phân tích ("1.842 tin tuyển dụng · tháng 11/2026") cùng chỉ một tập này.
- **"Tăng 12,4% so với tháng 10 (1.639 tin)"**: so 1.842 (26 ngày) với tháng 10 trọn tháng. Đây là chủ ý của câu chuyện, vì thị trường tăng mạnh.
- **Biến động theo mùa (cập nhật 11/12/2026)**: năm 2026 có lên có xuống (Tết làm tháng 2 giảm, giữa năm chững lại) nhưng mỗi tháng đều cao hơn cùng kỳ 2025; tháng 11 cao nhất toàn kỳ.

### 3.3 Câu chuyện và các con số cố định

Câu chuyện:
1. **Tăng tốc.** Tết 2025 làm tin giảm sâu. Năm 2026 vẫn giảm dịp Tết nhưng luôn cao hơn cùng kỳ, đỉnh 1.842 tin (+53,5% so với 11/2025).
2. **Làn sóng AI / Data.** AI/ML + Data là nhóm tăng nhanh nhất, **+38% so với đầu năm**. Kỹ năng LLM tăng **+61%** trong năm.
3. **Remote và Hybrid tăng.** Remote từ 8% lên 18%, Hybrid từ 22% lên 34%.
4. **Đà Nẵng trỗi dậy.** Tỉ trọng từ 7% lên 12%. TP.HCM vẫn dẫn đầu với 46%.
5. **Lương.** Trung vị **24 triệu/tháng**, tăng 1,5 triệu so với quý II. Senior nhận khoảng 3,2 lần Junior.
6. **Fresher khó hơn.** Tỉ lệ tin Intern/Fresher giảm từ 14% xuống 9%.

Số tin theo tháng (tổng **30.126**):

| Tháng | Tin | Tháng | Tin | Tháng | Tin |
|---|---|---|---|---|---|
| 12/2024 | 1.020 | 08/2025 | 1.150 | 04/2026 | 1.340 |
| 01/2025 | 840 | 09/2025 | 1.170 | 05/2026 | 1.390 |
| 02/2025 | 900 | 10/2025 | 1.190 | 06/2026 | 1.440 |
| 03/2025 | 1.080 | 11/2025 | 1.200 | 07/2026 | 1.490 |
| 04/2025 | 1.060 | 12/2025 | 1.180 | 08/2026 | 1.540 |
| 05/2025 | 1.110 | 01/2026 | 1.210 | 09/2026 | 1.590 |
| 06/2025 | 1.090 | 02/2026 | 1.235 | 10/2026 | **1.639** |
| 07/2025 | 1.130 | 03/2026 | 1.290 | 11/2026* | **1.842** |

\* Tính tới 26/11.

Các con số trong thiết kế phải khớp:

| Ở đâu | Con số |
|---|---|
| Trang chủ — KPI | 1842 tin tháng 11; ▲ 12,4% so với tháng 10 (1.639 tin); lương trung vị 24 tr/tháng, tăng 1,5 tr so với quý II; tăng nhanh nhất AI / Data +38% so với đầu năm |
| Trang chủ — lương theo cấp bậc | Intern 6 · Junior 14 · Middle 27 · Senior 45 (tr); "Senior nhận gấp ~3,2 lần Junior" |
| Khu vực (tháng 11) | TP.HCM 847 (46%) · Hà Nội 589 (32%) · Đà Nẵng 221 (12%) · Khác 185 (10%). Lĩnh vực dẫn đầu: TP.HCM là Data, Backend; Hà Nội là AI/ML, Fintech; Đà Nẵng là Frontend, Outsourcing |
| Việc làm | 1.842 tin đang mở; bộ lọc "Data" ra **286** tin → 36 trang × 8 thẻ |
| Phân tích — lương | Trung vị = gốc × hệ số. Gốc: Frontend 9, Backend 10, Data 10, AI/ML 13, DevOps 12, Mobile 9. Hệ số theo mốc 0/1/2/3/5/7/10+ năm: 1 / 1,4 / 1,8 / 2,2 / 3,0 / 3,8 / 4,6. Dải 25–75% = trung vị × [0,75; 1,3]. Ví dụ Data: 10, 14, 18, 22, 30, 38, 46 |
| Phân tích — top 8 kỹ năng (số tin, % so với cùng kỳ) | SQL 612 (+6%), Python 557 (+14%), ReactJS 498 (+3%), AWS 384 (+9%), Docker 338 (+5%), LLM 301 (+61%), Java 276 (−4%), Kubernetes 240 (+11%) |
| Phân tích — đi cùng nhau | Python → SQL 71%, Docker 38%, AWS 34%; React → TypeScript 66%, Next.js 29%; Spark → Airflow 58%, Kafka 41% |
| Mây kỹ năng trang chủ | SQL, Python, ReactJS, LLM ▲, AWS, Docker, Spark, Kubernetes; cỡ chữ tỉ lệ số tin |

**Bản ghi cố định:** những tin và công ty có trong thiết kế được đưa vào bộ dữ liệu đúng như thiết kế. Các tin này là tin mới nhất nên hiện lên đầu.
- 8 tin trang Việc làm: Senior Data Engineer (Spark/Airflow) – Mekong Data Lab 35–48; AI Engineer – LLM & RAG – Hạ Long AI 30–45; Data Analyst (Power BI) – Lotus Fintech 14–20; Analytics Engineer (dbt) – BlueReef Analytics 25–34; Machine Learning Engineer – NovaCloud Việt Nam 40–60; Data Engineer (Streaming/Kafka) – Saigon Commerce Tech 26–36; BI Developer – Lotus Fintech 20–28; Data Engineer Intern – Mekong Data Lab 5–7.
- Tin thêm ở trang chủ: Frontend Developer (ReactJS) – Sông Hàn Software 12–18.
- Nội dung 4 tab của các tin này lấy nguyên từ `design/source/O_ViecLam.dc.html`.

### 3.4 Lược đồ dữ liệu

`companies.json` (~45 công ty): `id, name, industry, size, city, district, lat, lng, letter, color, about, benefits[]`.

`jobs` (30.126 bản ghi, chỉ sinh trong bộ nhớ):

| Trường | Ghi chú |
|---|---|
| id, slug | `j-2026-11-0001`, `data-analyst-power-bi-lotus-fintech` |
| title, field, level | field: Frontend, Backend, Data, AI/ML, DevOps, Mobile; level: Intern, Fresher, Junior, Middle, Senior, Lead |
| expMin, expMax | năm kinh nghiệm, hiện ở tab Yêu cầu ("Kinh nghiệm yêu cầu: 2–4 năm") |
| salaryMin, salaryMax | triệu/tháng gross |
| workMode | Tại văn phòng / Hybrid / Remote |
| city, district, lat, lng | tin Remote: `city = "Remote"`, không có tọa độ |
| skills[] | 3–7 kỹ năng, chọn theo ma trận đồng xuất hiện |
| skillReqs[] | `{name, level}` với level ∈ Bắt buộc / Quan trọng / Nên có (tab Yêu cầu) |
| summary, responsibilities[] | tab Tổng quan ("Bạn sẽ làm") |
| benefits[] | tab Lương & phúc lợi |
| postedAt, expiresAt | expiresAt = postedAt + 30 ngày |
| companyId | |

### 3.5 Các file xuất ra (`/data`)

| File | Nội dung |
|---|---|
| `meta.json` | Mốc cập nhật, tổng số, danh sách lĩnh vực / cấp bậc / thành phố |
| `home.json` | Toàn bộ số liệu trang chủ đã tính sẵn |
| `jobs-index.json` | 1.842 tin đang mở, chỉ các trường cho thẻ và lọc |
| `jobs/detail-XX.json` | Chi tiết tin, ~100 tin/file, tải khi mở ngăn |
| `companies.json` | Công ty |
| `salary.json` | Lĩnh vực × mốc kinh nghiệm: p25, p50, p75, n |
| `skills.json` | Top 8, % so với cùng kỳ, cặp đồng xuất hiện, mây kỹ năng |
| `geo.json` | Tháng 11: số tin theo quận/huyện (lat, lng) và 4 ô tỉ lệ khu vực |
| `monthly.json` | Số tin T1→T11/2026 cho biểu đồ trang chủ |
| `news-fallback.json` | 7 bài mẫu như thiết kế, có nhãn "BÀI MẪU" |

`jobs.csv` đầy đủ 30.126 dòng chỉ để đưa vào báo cáo, không deploy.

### 3.6 Script

```
data-gen/
  story.config.json   số tin theo tháng, tỉ trọng đầu kỳ/cuối kỳ, gốc + hệ số lương, kỹ năng, bản ghi cố định
  vocab/              mẫu tiêu đề, mô tả, yêu cầu, phúc lợi, công ty, quận/huyện + tọa độ
  lib/                rng.mjs (mulberry32), distribute.mjs (chia số nguyên giữ đúng tổng), salary.mjs, skills.mjs
  generate.mjs  aggregate.mjs  validate.mjs  export-csv.mjs
```

`npm run data` chạy generate → aggregate → validate, rồi `npm run sync` chép sang hai bản.

Cách sinh:
- Số tin theo tháng cố định. Chia cho lĩnh vực, thành phố, hình thức theo tỉ trọng nội suy giữa đầu kỳ và cuối kỳ, có nhiễu ±3%, và làm tròn sao cho tổng vẫn đúng.
- Lương sinh theo phân phối log-normal quanh trung vị đích, rồi hiệu chỉnh để p50 / p25 / p75 của tháng 11 đúng bảng ở 3.3.
- Kỹ năng: chọn kỹ năng chính theo lĩnh vực, thêm kỹ năng đi kèm theo xác suất đồng xuất hiện. Sau đó hiệu chỉnh để số tin top 8 trong tháng 11 khớp chính xác.

---

## 4. Hệ thống thiết kế

Giá trị gốc nằm trong `design/source/O_DesignSystem.dc.html` và bảng `D` / `L` trong từng file.

### 4.1 Token màu (đặt trên `html[data-theme]`)

| Token | Dark | Light "Biển sáng" |
|---|---|---|
| `--bg` | #061226 | #D4E7F7 |
| `--s1` | #0C1D38 | #F8FBFE |
| `--s2` | #12284A | #E7F1FA |
| `--s3` | #1A3560 | #C9DFF2 |
| `--line` | #1F3A66 | #B7D1E9 |
| `--tx` | #E6EEFB | #0A2540 |
| `--mu` | #A9BCDB | #2F4A68 |
| `--pr` | #4C8DFF | #0B57C9 |
| `--pr2` | #8DB8FF | #0A4AAE |
| `--onpr` | #04101F | #FFFFFF |
| `--ac` | #5CE1E6 | #0F766E |
| `--bar2` | #2F5DAA | #6E9FD8 |
| `--warn` | #FFB38A | #B4400F |
| `--err` | #FF8A8A | #B42318 |
| `--ok` | #4ADE9A | #15803D |
| `--dot` | #EAF2FF | #0A2540 |
| `--dr1` / `--dr2` | 44% / 48% | 53% / 57% |
| `--dotf` | drop-shadow(0 0 14px rgba(76,141,255,.55)) | none |

Light mode có thêm ánh san hô ở hero, CTA và đầu ngăn chi tiết (xem source).

### 4.2 Chữ

- Lexend cho tiêu đề, Be Vietnam Pro cho nội dung (900 cho chữ chấm), JetBrains Mono cho số và nhãn.
- Tự host bằng `@fontsource`, subset `vietnamese` + `latin`, woff2, `font-display: swap`, preload 2 file.

Chữ chấm (có dự phòng khi trình duyệt không hỗ trợ `background-clip:text`):

```css
.dot-text{background-image:radial-gradient(circle,var(--dot) var(--dr1),transparent var(--dr2));background-size:7px 7px;-webkit-background-clip:text;background-clip:text;color:transparent;filter:var(--dotf)}
@supports not ((-webkit-background-clip:text) or (background-clip:text)){.dot-text{color:var(--tx);background:none}}
```

### 4.3 Bố cục và responsive

- Khung tối đa 1280px (Việc làm 1360px), lề 32px; dưới 760px lề 18px.
- **Dưới 760px:** ẩn nav trên và nút "Tìm việc" trên header, hiện thanh tab 4 mục dưới đáy, ngăn chi tiết thành bottom sheet (thanh kéo, nền tối, bấm nền để đóng), tiêu đề chữ chấm co theo `clamp()`, nhãn trục lương rút gọn (0, 1n, 2n…), ẩn nhãn nổi trên bản đồ.
- Toàn bộ chép theo khối `@media (max-width:760px)` trong source.

---

## 5. Chức năng xuyên suốt

### 5.1 Light / Dark
- `data-theme` trên `<html>`. Lần đầu theo `prefers-color-scheme`, sau đó lưu `localStorage` (bọc try/catch).
- Script inline trong `<head>` đặt theme trước khi trang hiện, để không nháy màu.
- Nút mặt trời / mặt trăng trên header có `aria-pressed`.
- Khi đổi theme, gửi theme sang iframe bản đồ.
- `<meta name="color-scheme" content="dark light">` và `theme-color` theo từng chế độ.

### 5.2 Trạng thái (theo `desktop-*-5-trang-thai.png`)
- Nút: 3 loại × 6 trạng thái (mặc định, hover, nhấn, focus, vô hiệu, đang tải).
- Skeleton shimmer, tắt khi `prefers-reduced-motion`.
- Màn hình "ĐANG LẶN…", 404 "Trang này đã chìm xuống đáy biển", lỗi tải `FETCH_FAILED` có nút thử lại, offline, rỗng (không tìm thấy), 4 loại toast.

### 5.3 Bất đồng bộ và gọi API — module `fetcher`
- `fetchJSON(url, {timeout = 8000, retries = 2, signal, cacheKey, ttl})`.
- `AbortController` cho timeout và để hủy request cũ khi gõ tiếp hoặc đổi bộ lọc.
- Thử lại với backoff 400 → 1200ms, chỉ khi lỗi mạng hoặc 5xx; 4xx thì không thử lại.
- Cache trong bộ nhớ và `localStorage` theo `ttl` (tin tức 30 phút).
- Gọi song song bằng `Promise.allSettled`; khối nào lỗi thì chỉ khối đó hiện hộp lỗi.
- Ô tìm kiếm debounce 250ms. Bộ lọc ghi lên URL (`?q=&city=&chip=&sort=&page=&job=`).

### 5.4 Trình duyệt và truy cập
- Chrome, Edge, Firefox, Safari (macOS, iOS), hai bản gần nhất.
- Chú ý tiền tố `-webkit-background-clip`, `100dvh` có dự phòng, `backdrop-filter` có dự phòng nền đặc.
- Ngăn chi tiết: `role="dialog"`, bẫy focus, Esc để đóng, trả focus về thẻ. Tab: `role="tablist"`, di chuyển bằng phím mũi tên.
- Biểu đồ SVG có `role="img"` và `aria-label`. Tương phản ≥ 4.5:1, vùng bấm ≥ 44px.

### 5.5 Favicon và manifest

**Favicon** là biểu tượng nhỏ hiện trên tab trình duyệt và trong bookmark. Thiếu favicon thì tab hiện biểu tượng trống, trình duyệt báo lỗi 404 khi tìm `/favicon.ico`, và Lighthouse trừ điểm. Dùng logo ô vuông xanh chữ "IT" trong thiết kế:
- `favicon.svg`: chính, tự đổi màu theo dark/light bằng media query bên trong SVG.
- `favicon.ico` 32×32: cho trình duyệt cũ.
- `apple-touch-icon.png` 180×180: khi thêm vào màn hình iPhone.

**Web App Manifest** (`manifest.webmanifest`) là file JSON mô tả website như một ứng dụng. Nó cho phép "Thêm vào màn hình chính" trên điện thoại, hiện đúng tên, icon và màu thanh trạng thái:

```json
{"name":"ITMarket – Thị trường việc làm IT","short_name":"ITMarket","lang":"vi","start_url":"/","display":"standalone",
 "background_color":"#061226","theme_color":"#061226",
 "icons":[{"src":"/icons/192.png","sizes":"192x192","type":"image/png"},{"src":"/icons/512.png","sizes":"512x512","type":"image/png"},
          {"src":"/icons/512-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
```

Nhúng bằng `<link rel="manifest" href="/manifest.webmanifest">`. Không làm service worker hay chạy offline hoàn toàn, vì nằm ngoài thiết kế.

Ảnh `og.png` 1200×630 (hero chữ chấm + logo) dùng khi chia sẻ link lên Facebook, Zalo.

---

## 6. Từng trang (theo thiết kế, chỉ ghi phần cần làm "cho chạy thật")

### 6.1 Trang chủ
- Bố cục và nội dung đúng như `desktop-*-1-trang-chu.png`. Số liệu lấy từ `home.json`.
- Ô tìm kiếm và chip "Tìm nhiều" dẫn sang `/viec-lam?q=...`.
- Khối Tin AI lấy 3 bài đầu từ cùng nguồn với trang Tin AI.
- Biểu đồ "Tin tuyển dụng 2026 so với 2025" vẽ T1→T11 của hai năm bằng SVG.

### 6.2 Việc làm
- Lọc và tìm trên `jobs-index.json` ngay ở trình duyệt. Tìm kiếm bỏ dấu tiếng Việt ("ha noi" → Hà Nội).
- Chip lọc đúng 8 chip của thiết kế, bấm để bật/tắt, có "Xóa bộ lọc".
- Chọn thành phố; sắp xếp Mới nhất / Lương cao nhất.
- Dòng "Tìm thấy N việc làm cho bộ lọc … · đang hiển thị a–b". 8 thẻ/trang, phân trang dạng 1 2 3 … N.
- **Ngăn chi tiết:** bấm thẻ thì mở drawer phải (desktop) hoặc bottom sheet (mobile), thẻ đang chọn có viền sáng.
  - 4 tab: Tổng quan · Yêu cầu · Lương & phúc lợi (thanh so sánh "Tin này" và "Thị trường"; dòng "Cao hơn trung vị cùng vị trí khoảng X%"; phúc lợi) · Công ty.
  - Chi tiết tải từ `detail-XX.json`, trong lúc chờ hiện skeleton.
  - URL có `?job=slug`, nút Back đóng ngăn.

### 6.3 Phân tích
- **① Lương:**
  - 6 chip lĩnh vực; biểu đồ cột trung vị + dải 25–75% theo 7 mốc kinh nghiệm.
  - 3 ô số: Mới ra trường, Sau 5 năm, Nhận xét tự động.
  - Nhận xét sinh theo mẫu câu của thiết kế: "{Lĩnh vực}: lương trung vị tăng khoảng X lần sau 5 năm kinh nghiệm (từ A lên B triệu). Khoảng lương rộng dần theo thâm niên."
  - Số liệu lấy từ `salary.json`. Đổi lĩnh vực thì cột chuyển động mượt.
- **② Kỹ năng:** top 8 dạng thanh ngang kèm số tin và % (màu xanh khi tăng, đỏ khi giảm; LLM tô màu nhấn) và khối "Kỹ năng hay đi cùng nhau", đúng số ở 3.3.
- **③ Khu vực:**
  - Thay khung giữ chỗ bằng `<iframe src="/map/?theme=dark" loading="lazy" title="Bản đồ phân bố tin tuyển dụng IT">` cùng kích thước khung.
  - Bên phải giữ 4 ô tỉ lệ như thiết kế.
  - Trang `map/` dùng **Leaflet** (tự host), nền bản đồ OpenStreetMap hoặc Carto sáng/tối có ghi nguồn. Mỗi quận/huyện là một vòng tròn, bán kính theo căn bậc hai số tin, màu `--pr` / `--ac`, nhãn "TP.HCM · 847" như thiết kế. Bấm vòng tròn hiện popup số tin và lĩnh vực dẫn đầu.
  - Trang cha chỉ gửi theme vào iframe bằng `postMessage`, có kiểm tra `event.origin`.

### 6.4 Tin AI

| # | Nguồn | Ghi chú |
|---|---|---|
| 1 | GNews (gói Free: 100 request/ngày, 10 bài/request, trễ 12 giờ, CORS mọi domain, phi thương mại) | Gọi qua `api/news.js` trên Vercel, key ở biến môi trường `GNEWS_API_KEY`, cache `s-maxage=1800, stale-while-revalidate=3600` |
| 2 | Hacker News Search (Algolia), không cần key | `hn.algolia.com/api/v1/search_by_date?query=AI&tags=story` |
| 3 | `news-fallback.json` | 7 bài mẫu có nhãn "BÀI MẪU" |

- Không dùng NewsAPI.org, vì gói miễn phí chỉ cho chạy ở localhost.
- Giao diện đúng thiết kế. Chỉ hiển thị tiêu đề, mô tả và đoạn trích mà API trả về, có nút "Đọc bài gốc ↗" (`rel="noopener noreferrer"`).
- Ảnh lỗi hoặc không có ảnh thì dùng nền gradient như thiết kế. Chip chủ đề phân loại bằng từ khóa.

---

## 7. Kiểm thử

### 7.1 Unit test — Vitest (dùng cho cả hai bản)

Unit test là đoạn code tự động gọi một hàm với đầu vào biết trước rồi so kết quả. Nó bắt lỗi logic trước khi lỗi lộ ra trên giao diện. Chạy bằng `npm test`.

| Đối tượng | Kiểm tra |
|---|---|
| `fetcher` | Trả dữ liệu khi fetch thành công · hết `timeout` thì hủy và báo lỗi · lỗi 500 thử lại đúng 2 lần rồi báo lỗi · lỗi 404 không thử lại · cache còn hạn thì không gọi mạng · hết `ttl` thì gọi lại · abort từ ngoài thì dừng, không báo lỗi lên giao diện. Dùng fetch giả và đồng hồ giả (`vi.useFakeTimers`) để không phải chờ thật |
| Lọc / tìm việc làm | Bỏ dấu tiếng Việt · kết hợp nhiều chip · bộ lọc "Data" ra 286 · phân trang đúng a–b |
| URL state | Đọc và ghi query không mất bộ lọc |
| Tính biểu đồ | Tọa độ cột, dải, nhãn đúng với vài bộ số mẫu |
| Script dữ liệu | Cùng seed thì sinh ra giống hệt (so hash) · tổng từng tháng đúng bảng · mọi tin có công ty tồn tại · lương min ≤ max và nằm trong khoảng hợp lý · ngày đăng trong khoảng 12/2024–26/11/2026 · kỹ năng không trùng trong một tin · bản ghi cố định giữ đúng nội dung · mọi con số ở 3.3 khớp (dùng lại `validate.mjs`) |

### 7.2 End-to-end — Playwright (Chromium, Firefox, WebKit)

Luồng cần chạy: lọc và tìm; mở ngăn chi tiết, đổi 4 tab, Esc để đóng; đổi theme và tải lại trang vẫn giữ; xem mobile 390px (thanh tab, bottom sheet); giả lập API lỗi và offline thì thấy hộp lỗi; vào đường dẫn sai thì thấy 404.

Kèm **so ảnh với thiết kế**: chụp từng màn rồi đặt cạnh ảnh trong `design/screens/` để tự kiểm tra bằng mắt.

### 7.3 Lighthouse (mobile, trên bản đã deploy)

Performance ≥ 90 · Accessibility ≥ 95 · Best Practices 100 · SEO 100, cho 4 trang × 2 bản.

---

## 8. SEO và hiệu năng

- **SEO:**
  - `lang="vi"`; title và description riêng mỗi trang; canonical; Open Graph và Twitter card với `og.png`; `robots.txt`; `sitemap.xml`.
  - Mỗi trang một h1. JSON-LD `WebSite`. Không dùng `JobPosting` cho tin hư cấu.
  - Bản Vue prerender bằng vite-ssg, meta quản lý bằng `@unhead/vue`.
- **Hiệu năng:**
  - Font tự host, preload 2 file. CSS quan trọng đặt đầu trang; JS là module có `defer`; bản Vue tách code theo route.
  - Hero hiện từ HTML ngay, không chờ JS. `jobs-index.json` chỉ tải ở trang Việc làm; chi tiết tin chia nhỏ file; iframe `loading="lazy"`.
  - Đặt sẵn kích thước mọi khối (CLS < 0.05). Hiệu ứng chỉ dùng `transform` / `opacity`.
  - `vercel.json`: `cleanUrls`, cache dài cho `/assets` và font, cache ngắn cho `/data`, trang 404 tùy chỉnh.

---

## 9. Cấu trúc repo

```
itmarket/
├─ README.md  CLAUDE.md  package.json (scripts: data, sync, test)  .gitignore
├─ .claude/settings.json      tắt dòng đồng tác giả (mục 11)
├─ design/                    README, screens/, source/  (không deploy)
├─ data-gen/                  mục 3.6
├─ data/                      kết quả sinh
├─ shared/
│  ├─ map/                    index.html map.js map.css leaflet/
│  ├─ api/news.js
│  └─ lib/                    fetcher.js filter.js url-state.js chart-math.js normalize-vi.js
├─ tests/
│  ├─ unit/                   *.test.js (Vitest)
│  └─ e2e/                    *.spec.js (Playwright, chạy cho cả 2 bản)
├─ vanilla/
│  ├─ index.html viec-lam.html phan-tich.html tin-ai.html 404.html
│  ├─ assets/css/ (tokens base components pages/)  assets/js/ (core components pages)  assets/fonts/
│  ├─ favicon.svg favicon.ico apple-touch-icon.png icons/ manifest.webmanifest og.png
│  ├─ robots.txt sitemap.xml vercel.json
│  └─ data/ map/ api/ lib/   (chép từ /data và /shared bằng npm run sync)
└─ vue/
   ├─ index.html vite.config.js vercel.json package.json
   ├─ public/ (data map fonts favicon icons manifest og robots sitemap)
   ├─ api/news.js
   └─ src/ main.js App.vue router.js styles/ composables/ components/ pages/
```

---

## 10. Lộ trình

| GĐ | Việc | Model gợi ý | Xong khi |
|---|---|---|---|
| 0 | Khởi tạo repo, chép `design/`, `CLAUDE.md`, `.claude/settings.json`, Vitest + Playwright, cấu hình Git | Sonnet | Commit đầu tiên lên GitHub, `git log` không có dòng đồng tác giả |
| 1 | Dữ liệu tạo sinh + unit test dữ liệu | **Opus** | `npm run data` sạch, validate khớp mục 3.3, test dữ liệu xanh |
| 2 | Nền móng bản thuần: tokens, font, header, tab bar, footer, theme, fetcher (+ test), skeleton, trạng thái, toast, 404, favicon, manifest | Sonnet | Test fetcher xanh; đổi theme không nháy; 404 giống ảnh |
| 3a | Trang Việc làm + ngăn chi tiết | Sonnet | Giống ảnh ở 1440 và 390, dark và light; test lọc xanh |
| 3b | Trang Phân tích + `map/` | Sonnet | Như trên |
| 3c | Trang chủ + Tin AI + `api/news.js` | Sonnet | Như trên; tắt mạng vẫn hiện bài mẫu |
| 4 | E2E Playwright 3 trình duyệt + Lighthouse bản thuần | Sonnet | Test xanh, Lighthouse đạt mục 7.3 |
| 4.5 | **Rà soát bản thuần**: đọc toàn bộ code, đối chiếu thiết kế và kế hoạch, lập danh sách lỗi theo mức độ, sửa lỗi nghiêm trọng, chạy lại test + Lighthouse | **Opus** | File `REVIEW.md` liệt kê lỗi đã sửa và còn lại; test xanh; Lighthouse vẫn đạt |
| 5 | Bản Vue (dùng chung `shared/lib`, tokens, data) | **Opus** | Giống bản thuần; E2E chạy cho bản Vue xanh |
| 6 | README, dọn code, tag v1.0, push GitHub | Sonnet | `git log` sạch dòng đồng tác giả |
| 7 | Deploy 2 project Vercel + đo Lighthouse | Sonnet | 2 link `.vercel.app` chạy, Lighthouse đạt |
| — | Bị kẹt một lỗi quá 2 lần sửa | **Opus** | |

Repo để **public**, vì gói Vercel Hobby không hỗ trợ cộng tác trên repo private.

Deploy: 2 project Vercel từ 1 repo, Root Directory lần lượt là `vanilla` và `vue` (Framework Vite), thêm `GNEWS_API_KEY` cho cả hai.

---

## 11. Quy ước code và Git

- **Không viết comment trong code.** Không có chữ AI/Claude/generated trong code, commit, README (trừ phần mô tả tính năng Tin AI).
- **Commit không có `Co-Authored-By`.**
  - Trong `.claude/settings.json` đặt `{"includeCoAuthoredBy": false}`. Bản Claude Code mới có thể dùng khóa `attribution`, kiểm tra docs của bản đang dùng.
  - Sau commit đầu tiên chạy `git log --format=%B | grep -i -E "claude|co-authored"`, phải ra rỗng. Nếu còn thì sửa cài đặt rồi `git commit --amend`.
- Tác giả commit là `git config user.name` / `user.email` của bạn.
- Commit theo tính năng: `feat:`, `fix:`, `style:`, `test:`, `chore:`, `docs:`.
- Không commit `.env*`, key, `node_modules`, `dist`, `.vercel`. Định dạng code bằng Prettier.

---

## Phụ lục A — Prompt cho từng giai đoạn

Dán nguyên văn vào Claude Code. Trước mỗi giai đoạn chạy `/clear`, và đổi model bằng `/model` khi bảng mục 10 ghi Opus.

**GĐ0:** Thư mục `Kế hoạch thực hiện/` đang chứa KE_HOACH_ITMarket.md, CLAUDE.md và design.zip. Chép CLAUDE.md và KE_HOACH_ITMarket.md ra gốc repo, giải nén design.zip thành thư mục `design/` ở gốc repo; thêm `Kế hoạch thực hiện/` vào .gitignore. Đọc CLAUDE.md, KE_HOACH_ITMarket.md (mục 0, 2, 9, 11) và design/README.md. Làm Giai đoạn 0: tạo cấu trúc repo đúng mục 9, cài Vitest và Playwright, tạo .claude/settings.json tắt dòng đồng tác giả, .gitignore. Commit đầu tiên và kiểm tra git log như mục 11. Dừng lại báo cáo.

**GĐ1:** Đọc KE_HOACH_ITMarket.md mục 3 và 7.1 (phần Script dữ liệu), cùng design/source/O_ViecLam.dc.html để lấy bản ghi cố định. Làm Giai đoạn 1: viết data-gen, sinh và tổng hợp dữ liệu, validate.mjs kiểm tra mọi con số mục 3.3, viết unit test dữ liệu. Chạy npm run data và npm test đến khi sạch. Báo cáo kích thước từng file trong /data và in 5 tin ngẫu nhiên.

**GĐ2:** Đọc mục 4, 5, 7.1 (fetcher) và các ảnh design/screens/00-design-system.png, desktop-*-5-trang-thai.png. Làm Giai đoạn 2 cho bản vanilla. Chụp trang trạng thái và 404 ở 1440px và 390px, dark và light, so với ảnh thiết kế. Báo cáo những chỗ còn lệch.

**GĐ3a / 3b / 3c:** Đọc mục 6.x tương ứng, ảnh trong design/screens và file source tương ứng. Dựng trang [tên trang] cho bản vanilla đúng thiết kế, không thêm chức năng ngoài thiết kế. Viết test cho logic liên quan. Chụp ở 1440px và 390px, dark và light, so với ảnh thiết kế rồi sửa đến khi khớp. Báo cáo.

**GĐ4:** Viết E2E Playwright theo mục 7.2, chạy trên Chromium, Firefox, WebKit. Chạy Lighthouse mobile cho 4 trang, sửa đến khi đạt mục 7.3. Báo cáo điểm.

**GĐ4.5 (Opus):** Bạn là người rà soát. Đọc CLAUDE.md, KE_HOACH_ITMarket.md, design/README.md, rồi đọc toàn bộ code trong vanilla/ và shared/. Đối chiếu từng trang với design/screens ở 1440px và 390px, dark và light. Kiểm tra: giống thiết kế, đủ chức năng mục 5–6, trạng thái lỗi/rỗng/offline, truy cập, hiệu năng, không có comment, không có chữ AI/Claude, không có chức năng ngoài thiết kế. Ghi REVIEW.md: lỗi nghiêm trọng / nên sửa / nhỏ. Sửa hết lỗi nghiêm trọng và nên sửa, chạy lại test và Lighthouse. Báo cáo.

**GĐ5 (Opus):** Dựng bản Vue trong /vue theo mục 1.1 và 9, dùng chung shared/lib, tokens và data. Giao diện và hành vi giống hệt bản vanilla. Chạy lại E2E cho bản Vue. Báo cáo.

**GĐ6–7:** Viết README (ảnh chụp, cách chạy, giải thích dữ liệu tạo sinh), dọn code, kiểm tra git log theo mục 11, tag v1.0, push. Hướng dẫn tôi tạo 2 project Vercel theo mục 10; sau khi tôi deploy xong, đo Lighthouse trên 2 link và báo cáo.
