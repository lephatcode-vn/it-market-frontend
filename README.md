# ITMarket

Website phân tích thị trường việc làm IT tại Việt Nam. Đồ án môn Internet và Công nghệ Web (IE104), Nhóm 9.

Cùng một giao diện được làm bằng hai cách:

| | Bản thuần (`vanilla/`) | Bản Vue (`vue/`) |
|---|---|---|
| Công nghệ | HTML + CSS + JavaScript (ES modules), không framework | Vue 3 + Vue Router + Vite, Composition API |
| Kiểu trang | Nhiều trang HTML (MPA) | SPA, prerender từng route thành HTML tĩnh (vite-ssg) |
| Build | Không cần | `vite-ssg build` |

Hai bản dùng chung dữ liệu (`data/`), logic thuần (`shared/lib`), CSS và token màu (`shared/styles`), trang bản đồ nhúng (`shared/map`) và hàm serverless lấy tin (`shared/api/news.js`).

![Trang chủ](docs/screens/trang-chu.png)

| Việc làm | Phân tích |
|---|---|
| ![Việc làm](docs/screens/viec-lam.png) | ![Phân tích](docs/screens/phan-tich.png) |

| Tin AI | Di động |
|---|---|
| ![Tin AI](docs/screens/tin-ai.png) | ![Trang chủ di động](docs/screens/mobile-trang-chu.png) ![Việc làm di động](docs/screens/mobile-viec-lam.png) |

## Chức năng

- **Trang chủ**: KPI tháng 11, biểu đồ số tin theo tháng, mây kỹ năng, lương theo cấp bậc, tỉ lệ khu vực, việc làm mới đăng, 3 tin AI mới nhất.
- **Việc làm**: 1.842 tin đang mở; tìm kiếm không phân biệt dấu, lọc theo thành phố và chip (kết hợp được), sắp xếp, phân trang. Bộ lọc nằm trên URL nên chia sẻ link hay bấm Back đều giữ nguyên. Ngăn chi tiết 4 tab (bottom sheet trên di động), lưu tin vào trình duyệt.
- **Phân tích**: lương theo năm kinh nghiệm cho 6 mảng kèm nhận xét tự động, top 8 kỹ năng và các cặp kỹ năng hay đi cùng, bản đồ Leaflet nhúng bằng `<iframe>`, bảng tra lương 6 lĩnh vực × 7 mốc kinh nghiệm (`<caption>`, `<colgroup>`, `<thead>`/`<tbody>`/`<tfoot>`, `scope`, `colspan`/`rowspan`, `headers`) sắp xếp được theo cột.
- **Tin AI**: đọc tin trí tuệ nhân tạo từ API bên ngoài, tìm và lọc theo chủ đề. Nguồn lần lượt là GNews (khi có key), Hacker News, rồi 7 bài mẫu có nhãn "BÀI MẪU" khi API lỗi hoặc mất mạng.
- **Chung**: giao diện sáng/tối không nháy khi tải, thanh tab dưới đáy dưới 760px, mỗi khối có khung chờ, trạng thái rỗng, lỗi có nút thử lại và ngoại tuyến; trang 404 riêng; trang `/trang-thai` trình bày bộ trạng thái giao diện.

## Chạy thử

Cần Node.js 20 trở lên.

```bash
npm install
npm --prefix vue install
npm run data        # sinh dữ liệu: generate → aggregate → validate
npm run sync        # chép data/ và shared/ sang vanilla/ và vue/
npm run serve       # bản thuần: http://localhost:4173
npm run build:vue   # build bản Vue vào vue/dist
npm run serve:vue   # bản Vue: http://localhost:4174
```

`scripts/serve.mjs` là server tĩnh nhỏ mô phỏng Vercel: đường dẫn không đuôi `.html`, nén gzip, trang 404 và chạy `api/news.js` tại `/api/news`.

Tin AI cần biến môi trường `GNEWS_API_KEY` để lấy tin tiếng Việt từ GNews. Không có key thì dùng Hacker News, không có mạng thì dùng bài mẫu.

Sửa giao diện: sửa trong `shared/` (CSS, thư viện, bản đồ, API) rồi chạy `npm run sync`. Không sửa trực tiếp các bản chép trong `vanilla/lib`, `vanilla/data`, `vanilla/map`, `vanilla/assets/css/shared`, `vue/src/shared`, `vue/public`. CSS của bản thuần được nhúng vào từng trang HTML ở bước `sync`.

## Dữ liệu tạo sinh

Số liệu thị trường và tên công ty là hư cấu, sinh bằng script trong `data-gen/` với seed cố định 2026 nên chạy lại ra đúng như cũ.

- Khoảng thời gian 12/2024 đến 06:00 ngày 26/11/2026, tổng 30.126 tin. Năm 2026 số tin có lên xuống theo mùa (giảm dịp Tết tháng 2, chững lại giữa năm) nhưng tháng nào cũng cao hơn cùng kỳ 2025; tháng 11 cao nhất với 1.842 tin (cũng là số tin đang mở, vì mỗi tin có hạn 30 ngày).
- Câu chuyện: nhóm AI/ML và Data tăng nhanh nhất (+38% so với đầu năm), Remote và Hybrid tăng, Đà Nẵng tăng tỉ trọng, lương trung vị 24 triệu/tháng, Senior nhận khoảng 3,2 lần Junior.
- Cách sinh: số tin theo tháng cố định, chia cho lĩnh vực, thành phố, hình thức làm việc theo tỉ trọng nội suy giữa đầu kỳ và cuối kỳ có nhiễu nhỏ và làm tròn giữ đúng tổng; lương theo phân phối log-normal quanh trung vị rồi hiệu chỉnh để p25/p50/p75 khớp bảng; kỹ năng chọn theo lĩnh vực và ma trận đồng xuất hiện.
- `data-gen/validate.mjs` kiểm tra 173 điều kiện (tổng theo tháng, mọi tin có công ty, lương hợp lệ, ngày đăng trong khoảng, các con số hiển thị trên giao diện…). Mọi con số trên trang đều đọc từ `data/`, không gõ cứng.
- Kết quả trong `data/`: `meta.json`, `home.json`, `jobs-index.json` (1.842 tin cho thẻ và bộ lọc), `jobs/detail-XX.json` (chi tiết, tải khi mở ngăn), `companies.json`, `salary.json`, `skills.json`, `geo.json`, `monthly.json`, `news-fallback.json`. `npm run data:csv` xuất toàn bộ 30.126 tin ra CSV cho báo cáo.

## Kiểm thử

```bash
npm test               # Vitest: dữ liệu, fetcher, lọc, URL, biểu đồ, tin tức (49 test)
npm run test:e2e       # Playwright trên bản thuần (Chromium, Firefox, WebKit)
npm run test:e2e:vue   # cùng bộ test trên bản Vue (cần build trước)
npm run compare        # chụp và so từng điểm ảnh hai bản ở 1440px và 390px, sáng và tối
npm run lighthouse     # Lighthouse mobile 4 trang (cần npm run serve đang chạy)
```

Kết quả đo cục bộ (Lighthouse mobile, trung vị 3 lần, Performance / Accessibility / Best Practices / SEO):

| Trang | Bản thuần | Bản Vue |
|---|---|---|
| Trang chủ | 90 / 100 / 100 / 100 | 92 / 100 / 100 / 100 |
| Việc làm | 89 / 100 / 100 / 100 | 90 / 100 / 100 / 100 |
| Phân tích | 94 / 100 / 100 / 100 | 91 / 100 / 100 / 100 |
| Tin AI | 94 / 95 / 100 / 100 | 91 / 95 / 100 / 100 |

## Cấu trúc

```
data-gen/        script sinh dữ liệu (seed 2026)
data/            dữ liệu đã sinh, nguồn chung
shared/
  lib/           fetcher, lọc, URL, định dạng, biểu đồ, tin tức
  styles/        tokens, font, base, CSS từng trang
  map/           trang bản đồ Leaflet nhúng bằng iframe
  api/news.js    hàm serverless lấy tin AI
  static/        favicon, manifest, robots.txt, sitemap.xml
vanilla/         bản HTML + CSS + JS thuần
vue/             bản Vue 3 + Vite + vite-ssg
tests/unit       Vitest
tests/e2e        Playwright
scripts/         sync, serve, lighthouse, compare-builds, make-icons
design/          ảnh và mã nguồn thiết kế (không deploy)
```

## Deploy

Tạo 2 project Vercel từ cùng repo, Root Directory lần lượt là `vanilla` và `vue` (Framework: Vite, build `npm run build`, output `dist`). Thêm biến môi trường `GNEWS_API_KEY` cho cả hai nếu muốn lấy tin tiếng Việt. Tên miền trong `canonical`, Open Graph và `sitemap.xml` đang là `itmarket-nhom9.vercel.app`; đổi lại nếu dùng tên khác.
