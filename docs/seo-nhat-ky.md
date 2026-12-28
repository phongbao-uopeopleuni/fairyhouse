# Nhật ký nâng cấp SEO (12/2026)

Tệp này ghi những gì đã lên website, cách vận hành và việc còn mở. Đợt SEO sau thì thêm vào đây. Phần Google Business Profile theo dõi ở [seo-gbp-checklist.md](./seo-gbp-checklist.md).

## Đã lên website

| PR | Ngày gộp (giờ VN) | Nội dung |
| --- | --- | --- |
| [7](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/7) | 22/12/2026 | GĐ1 kỹ thuật, GĐ2 đo lượt bấm liên hệ, GĐ3 nội dung và ảnh |
| [8](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/8) | 22/12/2026 | Trang Điều khoản & quy định, căn giữa chân trang, câu xin phép ngắn hơn |
| [9](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/9) | 22/12/2026 | Đếm nút xem phòng, sửa link và hreflang, checklist GBP (GĐ4) |
| [10](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/10) | 22/12/2026 | Hiệu ứng cuộn và chuyển ảnh phòng nhẹ hơn |
| [11](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/11) | 22/12/2026 | Chỉ hỏi quyền đo một lần trong mỗi phiên truy cập |
| [12](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/12) | 23/12/2026 | Tạo nhật ký này và cập nhật README (chỉ tài liệu) |
| [13](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/13) | 23/12/2026 | Cập nhật ngày sửa đổi (`lastmod`) của 25 trang trong sitemap |
| [14](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/14) | 23/12/2026 | Bản đồ đúng hồ sơ Google, khoảng cách đo thật, bỏ lời khách không rõ nguồn, tệp xác minh Search Console |
| [15](https://github.com/phongbao-uopeopleuni/fairyhouse/pull/15) | 27/12/2026 | Cụm nút nổi không che nội dung, điền thẻ sự kiện trống, hiệu ứng cho ảnh |

**Nền có từ trước (13/06 và 29/06/2026, commit `88f545f`, `d7dc09c`, `85f5c99`):** đổi tên miền trong mã sang `.com`, viết lại title và description, thêm dữ liệu có cấu trúc, tạo `homestay-hue.html` làm trang đích cho quảng cáo Google, thêm từ khóa "kỳ nghỉ".

### Kỹ thuật
- `robots.txt` và `sitemap.xml` (25 URL) nằm trong `public/` để có trong bản build.
- Ảnh cần URL cố định (logo, ảnh chia sẻ, ảnh trong dữ liệu có cấu trúc) nằm trong `public/assets/images/`.
- Mọi trang có canonical, trừ hai trang 404. Các cặp trang Việt/Anh tương đương có hreflang hai chiều.
- `noindex`: hai trang 404, chính sách riêng tư và điều khoản, cả hai ngôn ngữ. Các trang này không có trong sitemap.
- Dữ liệu có cấu trúc có ở `index.html`, `homestay-hue.html` và `bai-viet/an-gi-o-hue.html`; trang tiếng Anh chưa có. Không tự thêm điểm đánh giá.
- Trang `lien-he.html` không tồn tại; link liên hệ trỏ về khối liên hệ ở chân trang.

### Nội dung và giao diện
- Mỗi trang một H1; sửa chính tả, alt và liên kết nội bộ.
- Thay ảnh kho bằng ảnh thật của cơ sở, dạng WebP kèm srcset (`public/assets/images/content/`).
- Không lấy được thời tiết thật thì không hiện số thay thế.
- Tăng tương phản, dùng được bằng bàn phím, tôn trọng chế độ giảm chuyển động.

## Đo lượt bấm liên hệ (GA4)

- Property **Fairy House Website**, mã đo `G-7359V5NFE0`, đặt ở `assets/js/consent.js`. Để trống mã là tắt đo và không hiện thanh hỏi.
- Cài đặt trong GA4 (22/12/2026): tiền VND, giờ Việt Nam; đo tự động chỉ bật lượt xem trang và cuộn trang; tắt Google signals và chia sẻ dữ liệu; ba nhãn bên dưới đã đăng ký làm thứ nguyên tùy chỉnh.
- Google Analytics chỉ tải khi khách bấm "Đồng ý" và chỉ trên `www.fairyshousehue.com`. Preview và localhost không gửi số liệu.
- Trình duyệt bật Global Privacy Control được coi như từ chối và không bị hỏi.
- Lựa chọn lưu trong `sessionStorage` của tab: chuyển trang hay tải lại không hỏi lại, phiên mới thì hỏi lại. Khách đổi ý bằng "Tùy chọn riêng tư" ở chân trang.
- Chỉ có một sự kiện tự đặt là `cta_click`, kèm ba nhãn:

| Nhãn | Giá trị |
| --- | --- |
| `cta_channel` | `phone`, `zalo`, `whatsapp`, `messenger`, `facebook`, `email`, `directions`, `booking` |
| `cta_placement` | `floating`, `header`, `footer`, `hero`, `room_widget`, `feedback`, `room_card`, `content` |
| `page_language` | `vi`, `en` |

- Nút mới ở đầu trang muốn tính là `hero` thì thêm `data-cta-placement="hero"` vào khối chứa nút.
- `feedback` là khối góp ý, không tính là lượt hỏi phòng.
- `booking` là lượt bấm sang trang phòng ở nút được đánh dấu `data-conversion="booking_cta"`, **không phải** lượt đặt phòng.
- Nhãn không chứa thông tin khách, số điện thoại, chữ trên nút hay URL đích.
- Đoạn Google Tag Manager trong `index.html` và `homestay-hue.html` đang bị ẩn (chú thích HTML), chưa dùng. Đừng bật lên: nó sẽ tải trước khi khách đồng ý.
- Số liệu chỉ gồm khách đã đồng ý, nên thấp hơn thực tế. Dùng để so các kênh, không dùng làm tổng số khách liên hệ.
- Ngày 22/12/2026 có vài lượt bấm thử; bỏ ngày này khi phân tích.

**Khi đổi số điện thoại, link Zalo, Messenger hoặc bản đồ:** sửa cả `CHANNELS` trong `assets/js/cta-tracking.js`, nếu không lượt bấm sẽ không được đếm.

**Khi đổi cách đo:** cập nhật cả hai trang chính sách riêng tư (`chinh-sach-rieng-tu.html` và `en/chinh-sach-rieng-tu.html`).

**Khi website tải thêm nội dung từ nơi khác** (ví dụ ảnh áp phích sự kiện đặt ở website khác): cập nhật mục "Dịch vụ giúp website hoạt động" trong hai trang đó.

### Mốc đổi giao diện cần nhớ khi đọc số liệu

- **27/12/2026 (PR 15), trước kỳ đo 28 ngày bắt đầu 28/12:** cụm nút nổi dùng chung một kiểu trên mọi trang. Dưới 1280px là thanh nút ở đáy; từ 1280 đến 1599px là nút tròn chỉ có biểu tượng, chữ hiện khi rê chuột; từ 1600px giữ nút có chữ. Kênh, link và nhãn đo không đổi. Lượt bấm `floating` trước và sau ngày này không so trực tiếp với nhau.
- Cùng ngày, ảnh có thêm hiệu ứng khi cuộn tới và khi rê chuột. Có thể ảnh hưởng số liệu cuộn trang.

## Trang Điều khoản & quy định

`dieu-khoan-quy-dinh.html` và bản `en/`. Chân trang mọi trang có link tới từng mục, nên giữ nguyên các `id` của tiêu đề. Nội dung chủ cơ sở chọn ngày 22/12/2026:
- Mức cọc trao đổi qua Zalo.
- Điều kiện đổi, hủy và hoàn cọc báo khi xác nhận, trước khi khách chuyển tiền.
- Nhận tiền mặt và chuyển khoản.
- Giữ yên tĩnh sau 22:00; bồi thường nếu làm hỏng đồ.

Nội dung chưa được luật sư xem. Khi đổi chính sách, sửa cả hai ngôn ngữ và ngày cập nhật ở đầu trang.

## Kiểm tra trước khi phát hành

```bash
node --test tests/*.test.mjs
npm run lint
npm run build
```

Trang HTML mới phải được thêm vào `vite.config.ts`, nếu không sẽ thiếu trong bản build. Trang muốn lên Google thì thêm vào `public/sitemap.xml`.

Khi đổi nội dung chính của trang (chữ, ảnh, liên kết trong bài), sửa `lastmod` của trang đó trong `public/sitemap.xml` thành ngày đổi. Chỉ đổi chân trang hoặc giao diện chung thì giữ nguyên ngày.

## Việc còn mở

- [x] GA4 đã nhận số liệu: báo cáo Events ngày 22/12 có 2 `cta_click`, đúng bằng số lượt bấm thử (kiểm ngày 23/12/2026).
- [ ] Search Console: tệp xác minh `public/googlee8e68a612577efbb.html` đã có trong mã, **không xóa**. Sau khi tệp lên website thì bấm Verify, gửi sitemap và lưu mốc ban đầu. Cách này xác minh `https://www.fairyshousehue.com/`; muốn xác minh cả tên miền thì thêm bản ghi TXT ở Squarespace.
- [ ] Hoàn tất checklist GBP (GĐ4).
- [ ] GĐ5: chọn CTA nổi bật và quyết định giữ hay gộp `homestay-hue.html`. Chỉ xét khi có đủ số liệu theo chu kỳ 28 ngày, dự kiến từ 28/12/2026. Trước đó giữ nguyên bố cục, đích CTA và canonical.

## Rà soát Search Console ngày 28/12/2026

- Báo cáo "Alternate page with proper canonical tag" xác định /index.html là URL phụ có canonical đúng về /. Đã chuẩn hóa 51 liên kết nội bộ trên 17 tệp HTML (logo, menu, chân trang, breadcrumb, quay lại từ 404 và chuyển ngôn ngữ). Giữ nguyên canonical, hreflang, sitemap, nội dung trang và /en/index.html; không sửa 22 URL "Discovered – currently not indexed".
- Chạy `npm run test:seo` để build và kiểm tra qua Vite Preview chỉ trên localhost. Kiểm tra từng URL sitemap trả 200, canonical tự trỏ, không noindex; quét các HTML đã build, metadata và JSON-LD để phát hiện link alias. Không dùng kết quả Vite để khẳng định hành vi redirect của Vercel.

### Redirect dự phòng (CHƯA BẬT)

Tệp `docs/vercel-index-redirect.candidate.json` chỉ là cấu hình chờ, KHÔNG phải `vercel.json` hoạt động. Quy tắc dự kiến chỉ chuyển /index.html sang / bằng HTTP 301, không chuyển /en/index.html, không đổi cleanUrls hoặc trailingSlash. Cú pháp statusCode theo [tài liệu chính thức Vercel](https://vercel.com/docs/project-configuration/vercel-json#redirects).

1. Chỉ khi chủ hệ thống duyệt Preview, tạo nhánh Preview riêng, áp dụng cấu hình ứng viên vào `vercel.json` (nếu có cấu hình mới, chỉ thêm quy tắc, không ghi đè). Không chạy trên production.
2. Sau khi Vercel Preview sẵn sàng, chạy `npm run test:seo:preview -- https://<preview>.vercel.app`. Kiểm tra bằng GET không tự theo redirect: /index.html phải trả 301 và Location đúng gốc Preview; / phải trả 200 và canonical production, /en/index.html phải trả 200 với canonical tiếng Anh.
3. Chỉ khi cả ba kiểm tra đạt và được chủ hệ thống duyệt thì kích hoạt cấu hình trong nhánh phát hành. Nếu lỗi, giữ redirect chưa bật; không dùng wildcard hoặc chuyển hướng toàn bộ về trang chủ.
4. Sau khi được duyệt triển khai production, kiểm lại 25 URL sitemap và hai trang chủ, phát hiện vòng lặp/chuỗi redirect, rồi mới xem xét Validate fix cho vấn đề đã thực sự xử lý. Không gửi xác thực Search Console khi chưa duyệt.
