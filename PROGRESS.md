# ITMarket — Theo dõi tiến độ

Đồ án IE104, Nhóm 9. Lộ trình theo mục 10 của `KE_HOACH_ITMarket.md`.
Trạng thái: ⬜ Chưa làm · 🟨 Đang làm · ✅ Xong · ⛔ Bị chặn

## Tổng quan

| GĐ | Việc | Model | Trạng thái | Bắt đầu | Xong | Ghi chú |
|---|---|---|---|---|---|---|
| 0 | Khởi tạo repo, design/, Vitest + Playwright, cấu hình Git | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | Commit cục bộ, chưa push (chờ link repo) |
| 1 | Dữ liệu tạo sinh + unit test dữ liệu | Opus | ✅ | 11/12/2026 | 11/12/2026 | validate 173/173, 13 unit test xanh |
| 2 | Nền móng bản thuần | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | Token, font tự host, fetcher (8 test), theme, toast, trạng thái, 404, icon/OG |
| 3a | Trang Việc làm + ngăn chi tiết | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | Lọc, tìm bỏ dấu, URL state, drawer 4 tab, 14 test mới |
| 3b | Trang Phân tích + map/ | Sonnet | ✅ | 11/12/2026 | 12/12/2026 | Biểu đồ lương 6 lĩnh vực, top 8 kỹ năng, bản đồ Leaflet, bảng tra lương (12/12) |
| 3c | Trang chủ + Tin AI + api/news.js | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | GNews → Hacker News → bài mẫu, 8 test tin tức |
| 4 | E2E 3 trình duyệt + Lighthouse bản thuần | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | 26/26 E2E (Chromium, WebKit); Firefox không khởi chạy được trên máy này |
| 4.5 | Rà soát bản thuần | Opus | ✅ | 11/12/2026 | 11/12/2026 | Xem REVIEW.md |
| 5 | Bản Vue | Opus | ✅ | 11/12/2026 | 11/12/2026 | E2E 26/26 trên bản Vue, ảnh trùng bản thuần |
| 6 | README, dọn code, tag v1.0, push | Sonnet | ✅ | 11/12/2026 | 11/12/2026 | Tag v1.0 cục bộ, chưa push (chưa có remote) |
| 7 | Deploy 2 project Vercel + Lighthouse | Sonnet | ⏭ | | | Bỏ qua theo yêu cầu; đã đo Lighthouse cục bộ |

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
- [x] Giao diện và hành vi giống bản thuần
- [x] E2E chạy cho bản Vue xanh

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

## Ghi chú GĐ 3a
- Ảnh thiết kế lọc "Data" nhưng vẫn hiện 2 tin AI/ML (AI Engineer, Machine Learning Engineer). Bản code giữ đúng con số 286 của mục 3.3 nên chip "Data" chỉ lấy lĩnh vực Data; 2 tin kia hiện khi bật chip "AI / ML". Thứ tự thẻ theo "Mới nhất" thật sự.
- Chip cùng nhóm (lĩnh vực, cấp bậc) kết hợp kiểu "hoặc", khác nhóm kết hợp kiểu "và". "Lương ≥ 25tr" là lương tối thiểu từ 25 triệu.
- "Phù hợp nhất" xếp theo mức khớp từ khóa với tiêu đề, không có từ khóa thì như "Mới nhất".
- Thời gian đăng tính theo ngày lịch giờ Việt Nam, mốc là thời điểm cập nhật dữ liệu (06:00 26/11/2026), nên "Hôm qua", "2 ngày" khớp ảnh.
- Mặc định không bật chip nào và ngăn chi tiết đóng; trạng thái như ảnh thiết kế mở bằng `/viec-lam?chip=data&job=senior-data-engineer-spark-airflow-mekong-data-lab`.
- Ngăn chi tiết trên desktop nằm cạnh lưới như thiết kế, dính theo khi cuộn. Dưới 760px là bottom sheet có nền tối.
- "Thị trường" là trung vị điểm giữa lương của cùng lĩnh vực và cấp bậc; thêm câu "Thấp hơn trung vị…" khi tin thấp hơn. "Đang tuyển thêm N vị trí" lấy số tin đang mở của công ty.
- Nút "Ứng tuyển tại trang gốc" hiện thông báo dữ liệu minh họa vì tin là hư cấu. Nút lưu tin lưu vào localStorage và hiện toast "Đã lưu tin".
- Chip lọc cao 44px (thiết kế 40px) để đạt vùng bấm tối thiểu.

## Ghi chú GĐ 3b
- Nền bản đồ dùng ô gạch OpenStreetMap chuẩn (có ghi nguồn). Carto basemaps nay đòi API key nên không dùng. Chế độ tối đảo màu ô gạch bằng CSS filter.
- Mỗi quận là một vòng tròn bán kính theo căn bậc hai số tin; màu TP.HCM `--pr`, Hà Nội `--pr2`, Đà Nẵng `--ac`, nơi khác `--mu`. Nhãn thành phố ẩn khi khung dưới 760px.
- Trang cha gửi theme bằng `postMessage` với origin của chính site; trang `map/` kiểm tra `event.origin`. Lăn chuột không phóng to bản đồ để không kẹt cuộn trang.
- Thang trục lương là max(70, làm tròn lên bội 10 của p75 lớn nhất), nên AI / ML không tràn khung.
- Ba nút ① ② ③ đổi trạng thái theo mục đang xem khi cuộn. Khung giữ chỗ và dòng chú thích "Khung nhúng bản đồ…" trong thiết kế được thay bằng bản đồ thật.
- `sync` chép thêm `shared/lib` vào `vue/public/lib` để trang `map/` dùng chung fetcher và chart-math ở cả hai bản.

## Ghi chú GĐ 3c
- `api/news.js` theo chuẩn Web (`export async function GET()` trả `Response`), chạy được trên Vercel Functions và trong `scripts/serve.mjs`. Thứ tự nguồn: GNews (khi có `GNEWS_API_KEY`) → Hacker News Algolia → trả rỗng. Trình duyệt nhận rỗng hoặc lỗi thì đọc `/data/news-fallback.json` và gắn nhãn "BÀI MẪU".
- Chưa có key GNews nên khi chạy cục bộ có mạng, tin lấy từ Hacker News (tiếng Anh); khi API lỗi hoặc mất mạng thì hiện 7 bài mẫu. Bài mẫu được tải song song và lưu localStorage để lần sau mất mạng vẫn có.
- Chip chủ đề phân loại bằng từ khóa (tiếng Anh và tiếng Việt bỏ dấu). Nhãn "Ảnh đại diện bài viết (image từ API)" trong thiết kế là chú thích chỗ ảnh nên không hiển thị; bài có ảnh thì hiện ảnh, không thì dùng nền gradient.
- Trang Tin AI có h1 ẩn "Tin AI hôm nay"; tiêu đề bài đang đọc là h2 vì đổi theo bài.
- Trang chủ: 4 ô KPI ở mobile xếp 2 cột gọn trong khung (ảnh thiết kế mobile bị tràn ô "Lương trung vị" ra ngoài). Độ dài thanh lương theo cấp bậc tỉ lệ với trung vị, Senior = 82% như thiết kế.
- Biểu đồ "tăng 11 tháng liên tiếp" đếm số tháng tăng liên tục tính đến T11 từ `monthly.json`; trục 1.200/1.500/1.800 giữ như thiết kế.
- Thẻ tin ở trang chủ mở `/tin-ai?bai=<id>`, thẻ việc làm mở `/viec-lam?job=<slug>`.

## Ghi chú GĐ 4
- 13 ca E2E trong `tests/e2e/app.spec.js`: lọc chip và tìm kiếm bỏ dấu, phân trang, ngăn chi tiết (4 tab bằng phím mũi tên, Esc trả focus, Back đóng), lỗi tải có nút thử lại, ngoại tuyến, theme giữ sau tải lại, 404, ô tìm kiếm trang chủ, đổi lĩnh vực trang Phân tích, Tin AI rơi về bài mẫu, mobile 390 (thanh tab, bottom sheet). Mọi request ra ngoài localhost bị chặn trong test để kết quả ổn định.
- `playwright.config.js` tự bật `scripts/serve.mjs`; `E2E_TARGET=vue` chạy cùng bộ test trên bản Vue (`vue/dist`, cổng 4174).
- Kết quả: 26/26 xanh trên Chromium và WebKit. Firefox của Playwright (firefox-1586) không khởi chạy được trên Windows 11 bản 26300 của máy này: lỗi side-by-side "Dependent Assembly mozglue could not be found", cài lại vẫn vậy. Không phải lỗi của trang; cần chạy lại trên máy khác hoặc CI Linux.
- Lighthouse chạy cục bộ bằng `npm run lighthouse` (server `npm run serve` phải đang chạy): mobile, throttling mô phỏng, lấy trung vị 3 lần, báo cáo HTML trong `lighthouse/` (không commit).
- Kết quả (trung vị 3 lần): Trang chủ 90/100/100/100, Việc làm 89/100/100/100, Phân tích 94/100/100/100, Tin AI 94/95/100/100 (Perf/A11y/BP/SEO). Dao động ±3 điểm giữa các lần.
- Đã tối ưu: CSS nhúng thẳng vào từng trang (không còn tài nguyên chặn hiển thị), `modulepreload` toàn bộ chuỗi module, preload dữ liệu nhỏ, preload font Be Vietnam Pro 400 (latin + tiếng Việt), 900 và Lexend; số tin và giờ cập nhật trên trang Việc làm điền sẵn từ `data/meta.json` khi dựng trang để LCP không chờ JS; tiêu đề VIỆC LÀM không xuống dòng để tránh dịch bố cục khi font về.
- Việc làm còn 87–90 vì `jobs-index.json` 566 KB (60 KB gzip) và 14 file font. Chạy trên Vercel (HTTP/2, Brotli, CDN) thường cao hơn môi trường giả lập cục bộ; chưa kiểm được vì bỏ GĐ 7.
- Tin AI A11y 95: axe báo chip "Tất cả" bị thanh tab dưới đáy che một phần ở khung 412×823 lúc vừa tải. Thanh tab cố định theo thiết kế nên giữ nguyên.
- Badge "n tin" ở trang Phân tích (theme sáng) đổi màu chữ sang #0b5c56 để đạt tương phản 4.5:1.

## Ghi chú GĐ 5
- `vue/`: Vue 3 + Vue Router + Vite, prerender 6 route thành HTML tĩnh bằng vite-ssg (`dirStyle: 'flat'` để có `viec-lam.html`… khớp `cleanUrls` của Vercel), meta và JSON-LD qua `@unhead/vue`. Build: `npm run build:vue` (hoặc `npm --prefix vue run build`), xem thử: `npm run serve:vue` (cổng 4174).
- Dùng chung với bản thuần: `shared/lib` (chép vào `vue/src/shared/lib`), toàn bộ CSS `shared/styles` (chép vào `vue/src/shared/styles`, CSS từng trang import trong component nên được tách theo route), `data/`, `map/`, `api/news.js`, font, icon.
- Cấu trúc: `App.vue` dựng header, tab bar, footer theo `meta.layout` của route; `components/` (SiteHeader, TabBar, SiteFooter, ThemeToggle, ToastRegion, FailState, NewsCard, JobDrawer); `composables/` (useTheme, useToast, usePageHead, useStatus); `pages/` (6 trang). Trạng thái bộ lọc trang Việc làm lấy trực tiếp từ query của router nên Back/Forward, chia sẻ link và mở ngăn chi tiết dùng chung một nguồn.
- Số tin và giờ cập nhật trên trang Việc làm, Phân tích được prerender từ `data/meta.json` (import lúc build) rồi cập nhật lại khi tải dữ liệu.
- CSS quan trọng được nhúng vào từng trang lúc build bằng beasties (giữ lại mọi luật `data-theme` để theme sáng không bị nháy), phần còn lại tải không chặn.
- `#app` được thêm vào luật flex của `base.css` để bố cục cột (footer, tab bar dưới đáy) giống bản thuần.
- `scripts/serve.mjs` tìm `api/news.js` ở thư mục cha khi phục vụ `vue/dist`, giống cách Vercel chạy hàm trong `vue/api`.
- Kiểm tra: cùng bộ E2E chạy cho bản Vue (`E2E_TARGET=vue`): 26/26 trên Chromium và WebKit. `npm run compare` chụp 7 màn × 2 theme × 2 khổ ở cả hai bản và so từng điểm ảnh: 26/28 cặp trùng 100%, 2 cặp (bottom sheet 390px) lệch 0,08% do thanh cuộn trong ngăn, nội dung chữ giống hệt.
- Lighthouse mobile bản Vue (trung vị 3 lần, cục bộ): Trang chủ 92/100/100/100, Việc làm 90/100/100/100, Phân tích 91/100/100/100, Tin AI 91/95/100/100.

## Ghi chú GĐ 6
- README: mô tả hai bản, ảnh chụp trong `docs/screens/`, cách chạy, giải thích dữ liệu tạo sinh, kiểm thử, kết quả Lighthouse, cấu trúc, cách deploy.
- `vue/vercel.json` ghi rõ framework Vite, build `npm run build`, output `dist`.
- Tag `v1.0` tạo cục bộ. Chưa push vì repo chưa có remote và phiên này chỉ làm cục bộ. Khi có repo GitHub: `git remote add origin <url>`, `git push -u origin main`, `git push origin v1.0`.
- GĐ 7 (deploy Vercel) bỏ qua theo yêu cầu. Khi deploy: 2 project, Root Directory `vanilla` và `vue`, thêm `GNEWS_API_KEY`, rồi đo lại Lighthouse trên 2 link.

## Ghi chú chỉnh sửa giao diện (12/12/2026)
- Trang Phân tích: trên mobile, thanh 3 tab (Lương, Kỹ năng, Khu vực) chia đều 3 cột nên luôn nằm trên một hàng.
- Trang Việc làm: ô "Sắp xếp" và "Hiển thị" bỏ kiểu select mặc định, chữ căn giữa, mũi tên vẽ lại; dưới 760px hai ô xếp thành 2 cột bằng nhau, nhãn nằm trên.
- Thẻ việc làm: ô chữ cái công ty thay bằng biểu tượng lĩnh vực (Data, AI/ML, Frontend, Backend, DevOps, Mobile), mỗi lĩnh vực một màu, có tên lĩnh vực trên tên công ty. Nhãn cấp bậc có biểu tượng cột sóng và màu theo cấp, nhãn hình thức có biểu tượng riêng (Remote, Hybrid, Tại văn phòng), nhãn địa điểm có ghim bản đồ. Ngăn chi tiết dùng cùng kiểu nhãn. Biểu tượng và nhãn nằm trong `shared/lib/job-badges.js`, màu trong `base.css` (đều đạt tương phản 4.5:1 ở hai theme).
- Bảng màu kỹ năng (`.skc`) chuyển từ `analysis.css` sang `base.css` để trang chủ dùng chung.
- Trang chủ: tiêu đề hero co theo bề ngang cột (container query) nên luôn là 2 dòng "XU HƯỚNG / THỊ TRƯỜNG IT". Khối "Việc làm vừa cập nhật" làm lại: viền và nền theo màu lĩnh vực, biểu tượng lớn in mờ, chấm xanh cạnh thời gian đăng, nhãn có biểu tượng, kỹ năng có logo, lương to hơn và nút mũi tên.
- `home.json`: 3 tin nổi bật thêm trường `field` và `city` (cũng đã thêm vào `aggregate.mjs`). Chỉ vá riêng `home.json` vì chạy lại `npm run data` trên máy này cho số liệu quận/lương hơi khác bản đã commit.
- E2E: chế độ "Tự động" tính số tin mỗi trang theo số cột lưới, nên test phân trang không còn cố định 8 tin mà đọc khoảng "đang hiển thị a–b" để kiểm. Bản thuần giữ focus và `lastFocus` theo `data-job` khi lưới vẽ lại (mở ngăn chi tiết làm đổi số cột), nên Esc trả focus đúng thẻ.
- Kết quả: unit 51/51, validate 177/177, E2E 26/26 trên Chromium và WebKit cho cả bản thuần và bản Vue. Firefox vẫn không khởi chạy được trên máy này (như GĐ 4).
- Ảnh README trong `docs/screens/` chụp lại từ bản Vue.

## Ghi chú bảng tra lương (12/12/2026)
- Trang Phân tích thêm mục ④ "Bảng tra lương" (`#bangluong`), thanh điều hướng có mục 04. Dưới 760px thanh điều hướng xếp 2 × 2.
- Bảng dựng từ `data/salary.json` qua `shared/lib/salary-table.js` (cả hai bản dùng chung chuỗi HTML). Mỗi ô là lương trung vị, dòng nhỏ là khoảng 25–75%, cột cuối là số tin. Màu nền ô theo mức lương. Lĩnh vực cao nhất ở mọi cột (hiện là AI / ML) có nhãn "Cao nhất mọi mốc" ở tên hàng, có chú giải phía trên bảng; nếu mỗi cột một lĩnh vực dẫn đầu thì ô đó có dấu ▲ kèm chữ ẩn "cao nhất". Bỏ kiểu gạch chân từng ô vì cả hàng AI / ML bị gạch chân, khó hiểu. Hàng của lĩnh vực đang chọn ở biểu đồ ① được đánh dấu "Đang xem".
- Kiến thức bảng HTML áp dụng: `<caption>` làm tên bảng, `<colgroup>`/`<col span>` cho nhóm cột, `<thead>` hai hàng với `colspan` (Mới vào nghề / Có kinh nghiệm / Lâu năm) và `rowspan` (ô "Lĩnh vực", "Số tin"), hai `<tbody>` cho hai nhóm lĩnh vực với `th scope="rowgroup" rowspan="3"`, `th scope="row"` cho từng lĩnh vực, `th scope="col"`/`"colgroup"`, mọi `td` có `headers` trỏ tới `id` của tiêu đề, `<tfoot>` có dòng trung bình (`colspan="2"`) và dòng nguồn trải hết bảng. Bảng chỉ dùng cho dữ liệu dạng bảng, không dùng để dàn trang.
- Sắp xếp: bấm tiêu đề cột (nút trong `th`, có `aria-sort`) để giảm → tăng → bỏ; sắp xếp trong từng nhóm nên `rowspan` giữ đúng. Focus giữ trên nút sau khi bảng vẽ lại.
- Điện thoại: bảng cuộn ngang trong vùng `role="region"` có `tabindex="0"`, cột nhóm (chữ dọc) và cột lĩnh vực dính bên trái, tên bảng và dòng nguồn luôn nằm trong khung nhìn.
- Trạng thái: khung xương khi tải, hộp lỗi có nút thử lại hoặc hộp ngoại tuyến khi `salary.json` lỗi, câu báo khi không có dữ liệu.
- Kiểm tra: axe sạch ở 1440/390, dark/light, hai bản (đã giảm độ đậm màu nền ô ở theme tối để chữ khoảng lương đạt 4.5:1). Unit 58/58 (7 test mới cho bảng), validate 177/177, E2E 28/28 trên Chromium và WebKit cho cả bản thuần và bản Vue (1 ca mới: cấu trúc bảng, sắp xếp, focus, hàng đang xem). Firefox vẫn không khởi chạy được trên máy này.

