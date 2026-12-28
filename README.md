# Fairy's House Huế

Website giới thiệu chính thức cho **Fairy's House Homestay Huế** tại **19 Lương Văn Can, Phường An Cựu, TP Huế**.

## Mục tiêu

- Giới thiệu phòng, tiện nghi và không gian homestay
- Điều hướng khách liên hệ trực tiếp để đặt phòng
- Giữ trải nghiệm nhanh, sạch, responsive

## Công nghệ

- HTML5
- CSS3
- Vanilla JavaScript
- Vite

## Quy tắc quan trọng

- Không dùng form đặt phòng hoặc form đăng ký
- Đặt phòng chỉ qua liên hệ trực tiếp
- Hotline: `tel:0971045045`
- Zalo: `http://zalo.me/84971045045`

## Cấu trúc chính

- `index.html`, `phong.html`, `gioi-thieu.html`, `homestay-hue.html`, `cam-nang-hue.html`, `phong/`, `bai-viet/`: bản tiếng Việt
- `chinh-sach-rieng-tu.html`, `dieu-khoan-quy-dinh.html`: chính sách riêng tư, điều khoản và quy định
- `en/`: bản tiếng Anh
- `assets/css/style.css`: giao diện chính; `assets/css/consent.css`: thanh hỏi quyền đo và các trang chính sách
- `assets/js/main.js`: menu, lightbox, weather ticker
- `assets/js/motion.js`: hiệu ứng cuộn, hiệu ứng ảnh, chuyển ảnh phòng
- `assets/js/consent.js`, `assets/js/cta-tracking.js`: hỏi quyền và đo lượt bấm liên hệ bằng GA4
- `public/`: `robots.txt`, `sitemap.xml` và ảnh cần URL cố định
- `docs/`: [nhật ký SEO](./docs/seo-nhat-ky.md), [checklist Google Business Profile](./docs/seo-gbp-checklist.md)
- `tests/`: chạy bằng `node --test tests/*.test.mjs`
- `assets/images/`: hình ảnh dự án

## Chạy local

```bash
npm ci
npm run dev
```

Dùng `npm ci` để cài đúng theo `package-lock.json` mà không sửa tệp này. Chỉ dùng `npm install` khi thêm hoặc nâng cấp thư viện, rồi commit kèm `package-lock.json`.

## Nút nổi và hiệu ứng ảnh

**Cụm nút nổi** (`.floating-cta--dock`) nằm trong HTML của từng trang. Khi thêm trang hoặc đổi nút, sửa ở mọi trang của cả hai ngôn ngữ. Mỗi nút cần có biểu tượng trong `.floating-cta__icon`, vì ở nhiều cỡ màn hình chữ bị ẩn.

| Bề rộng màn hình | Cách hiển thị |
| --- | --- |
| Dưới 1280px | Thanh nút ở đáy, nút "lên đầu trang" cùng hàng, thanh hỏi quyền nằm phía trên |
| 1280–1599px | Nút tròn trong lề phải, chữ hiện khi rê chuột hoặc dùng bàn phím |
| Từ 1600px | Nút có chữ |

Mốc 1280px có ở cả `assets/css/style.css` và `assets/js/consent.js` (`isNarrow`). Đổi thì sửa cả hai, nếu không thanh hỏi quyền có thể đè lên thanh nút.

**Hiệu ứng ảnh** chạy khi cuộn tới (một lần mỗi ảnh), khi rê chuột, khi đổi ảnh phòng và ở ảnh bìa trang chủ. Tất cả tắt khi khách bật giảm chuyển động.

- Muốn một ảnh mới có hiệu ứng, bọc ảnh trong `<div class="photo-frame">`.
- Thêm loại khung khác thì sửa cả `PHOTO_FRAMES` trong `assets/js/motion.js` và mục `PHOTO EFFECTS` trong `assets/css/style.css`. Khung phải có `position: relative` và `overflow: hidden`.
- Ảnh trong bài viết và áp phích sự kiện cố ý để yên cho dễ đọc.

## Ghi chú

- Khi sửa nội dung trang chủ hoặc CTA, cần kiểm tra cả bản Việt và bản Anh
- Widget thời tiết phải luôn lấy dữ liệu cho **thành phố Huế**
- Mục sự kiện Huế nằm trên trang chủ ở `index.html` và `en/index.html`, không tự đồng bộ với Facebook. Khi có sự kiện, thêm thẻ vào `.events-track` ở cả hai bản. Mỗi thẻ cần có tên, giới thiệu, địa điểm, giờ, ngày bắt đầu, ngày kết thúc, các hoạt động và nguồn thông tin (kèm liên kết nếu có); ghi rõ thông tin chưa có thay vì tự suy đoán. Chỉ dùng ảnh được phép sử dụng, có ghi nguồn.
- Với sự kiện có ngày kết thúc xác định, thêm `data-event-end="YYYY-MM-DD"` vào thẻ ở cả hai bản. Từ ngày hôm sau theo giờ Huế, sự kiện tự chuyển sang danh sách đã diễn ra, được thu gọn mặc định; mở danh sách để xem ngày bắt đầu và tên sự kiện, xếp ngày bắt đầu gần nhất trước. Nếu chưa biết ngày kết thúc, không thêm thuộc tính này: danh sách phân loại theo ngày hoạt động được ghi, không khẳng định triển lãm đã kết thúc. Khi các nguồn ghi ngày khác nhau, dùng ngày kết thúc muộn nhất có nguồn.
- Sự kiện chưa có áp phích được phép dùng thì thay ảnh bằng khối `.event-card__poster--text` ghi giờ, ngày và địa điểm, như thẻ "Cờ người ở Núi Bân". Không để trống phần ảnh.
- Đánh dấu ngày bắt đầu hoặc ngày hoạt động được ghi bằng `<time data-event-start datetime="YYYY-MM-DD">` ở cả hai bản để hiển thị trạng thái sắp hoặc đang diễn ra theo ngày tại Huế.
- Mã sự kiện được theo dõi riêng trong [sổ quản lý sự kiện](./event-register.md), không hiển thị trên website. Mã có dạng `SK-T<tháng>-<số thứ tự>`, dùng tháng bắt đầu sự kiện và số thứ tự tiếp theo của các bài cùng tháng; giữ nguyên mã đã đăng và đối chiếu cùng sự kiện ở hai ngôn ngữ.
- Danh sách sự kiện ẩn thanh cuộn nhưng vẫn hỗ trợ vuốt, cuộn ngang và dùng phím mũi tên khi danh sách được chọn. Khi chỉ có một sự kiện, thẻ chiếm toàn bộ chiều ngang; khi có nhiều sự kiện, danh sách hiển thị các thẻ cuộn ngang. Nhấn ảnh hoặc mục chi tiết để mở thông tin sự kiện; liên kết xem ảnh lớn (nếu có) nằm trong phần chi tiết. Thẻ tự chuyển sau mỗi 5 giây khi đang hiển thị; các nút chuyển và tạm dừng chỉ hiện khi nhận tiêu điểm bàn phím, còn chế độ giảm chuyển động mặc định tắt tự chuyển.
