# Google Business Profile — checklist GĐ4 (22/12/2026)

Tổng hợp từ bản nháp GĐ4 ngày 22/12. Cập nhật 23/12/2026. Chưa thao tác trên GBP hay DNS.

## Xác nhận của chủ cơ sở (22/12/2026)

1. Giữ tên thương hiệu homestay đang dùng trên website: Fairy’s House Huế. Tên pháp nhân công ty khác; không dùng tên pháp nhân thay cho thương hiệu trong hồ sơ GBP. Đối chiếu chính tả với biển hiệu thực tế trước khi chỉnh GBP.
2. Chủ cơ sở xác nhận ghim Google Maps hiện tại là đúng để khách đến homestay (tọa độ tham chiếu 16.4540277, 107.5966546, tại 19 Lương Văn Can, phường An Cựu, Huế).
3. Chủ/quản lý trực tiếp hỗ trợ khách tại cơ sở. Không suy diễn thành dịch vụ đưa đón sân bay, lễ tân 24/7 hoặc chính sách tự nhận phòng.

## Trước khi cập nhật hồ sơ

- [ ] Hồ sơ "Fairy's House Hue" đã có người quản lý (có trả lời đánh giá), nhưng không nằm trong tài khoản Google dùng để kiểm tra ngày 23/12. Chủ tìm tài khoản đang quản lý/đã trả lời đánh giá; thêm quyền Manager nếu cần, chủ giữ Primary owner. Không tạo hồ sơ trùng hay tự yêu cầu sở hữu. Kiểm tra trạng thái xác minh và điều kiện lưu trú có tiếp khách tại chỗ.
- [ ] Đối chiếu tên, địa chỉ, số điện thoại, email với biển hiệu và giấy tờ; kiểm tra số phòng, tầng, diện tích/sức chứa, giờ nhận/trả phòng, gửi hành lý, chính sách đặt cọc/hủy, tiện nghi và ảnh có quyền sử dụng. Chỉ công bố dữ kiện có bằng chứng.
- [ ] Chốt trang Facebook chính thức, TikTok, các kênh đặt phòng/danh bạ đã sử dụng. Giữ danh mục Homestay nếu mô hình đủ điều kiện; không nhồi từ khóa vào tên.
- [ ] Chủ tạo/xác minh Search Console Domain property fairyshousehue.com (DNS TXT), cấp Full nếu cần; gửi sitemap hiện tại. Robots và sitemap đã lên production, xác nhận lại sau khi phát hành. Lưu baseline lượt hiển thị, truy vấn và click.

## Website và tín hiệu địa phương

- [x] Lời mời đánh giá Google trung lập, VI và EN; không yêu cầu 5 sao, không chỉ xin khách hài lòng. Không thưởng đổi đánh giá.
- [x] Ghim đã được chủ xác nhận khớp hồ sơ Google (CID 4223342160177995335). Bản đồ nhúng, `hasMap` và tọa độ trong dữ liệu có cấu trúc trỏ đúng hồ sơ. Khoảng cách đo lại ngày 23/12/2026 trên Google Maps từ ghim này, dùng chung cho VI, EN và FAQ:

  | Điểm đến | Quãng đường | Thời gian |
  | --- | --- | --- |
  | Chợ An Cựu | 650 m | 9 phút đi bộ |
  | Cung An Định | 850 m | 11 phút đi bộ |
  | Phố đi bộ Nguyễn Đình Chiểu | 2,0 km | 7 phút ô tô |
  | Cầu Trường Tiền | 2,3 km | 8 phút ô tô |
  | Ga Huế | 2,3 km | 6 phút ô tô |
  | Chợ Đông Ba | 2,8 km | 10 phút ô tô |
  | Phố Võ Thị Sáu | 2,8 km | 8 phút ô tô |
  | Đại Nội | 4,1 km | 12 phút ô tô |
  | Sân bay Phú Bài | 15,7 km | 29 phút ô tô |

- [ ] Nút "Chỉ đường" và "Mở bản đồ" vẫn dùng tọa độ và địa chỉ cũ (lệch ghim khoảng 7 m) để giữ nguyên đích CTA. Nếu đổi, sửa cả `CHANNELS` trong `assets/js/cta-tracking.js`.
- [ ] Đối chiếu chính tả tên thương hiệu đã xác nhận và địa chỉ: đồng bộ tên/địa chỉ/điện thoại trong metadata, JSON-LD (thêm bản EN nếu phù hợp), GBP, Facebook và danh bạ. Mô tả vị trí đã đổi từ "bên bờ sông" sang "gần sông An Cựu". Xác minh cách ghi địa giới, mã bưu chính; không đổi dữ kiện dựa trên suy đoán. Sửa mô tả bậc thang/tầng sau khi có thông tin xác nhận.
- [x] Đã bỏ 15 lời khách không rõ nguồn trên trang chủ VI và EN (chủ cơ sở quyết định 23/12/2026), thay bằng link tới đánh giá trên Google. Không thêm Review/AggregateRating tự đánh giá cho chính homestay.
- [ ] Xin đánh giá từ mọi khách bằng link/QR chính thức; phản hồi cả khen và chê. Đo lượt gọi/chỉ đường/click/hiển thị từ GBP và Search Console trước và sau cập nhật. Không cam kết thứ hạng.
- [ ] Trước triển khai: kiểm tra Rich Results Test, liên kết, CTA, tên miền và tính nhất quán song ngữ. Giữ nguyên đặt phòng trực tiếp, không thêm form.

## Tài liệu Google

- Quy định hồ sơ và danh tính: https://support.google.com/business/answer/3038177
- Ghim địa chỉ: https://support.google.com/business/answer/2853879
- Điều kiện hồ sơ: https://support.google.com/business/answer/13763036
- Quyền Manager: https://support.google.com/business/answer/3403100
- Đánh giá: https://support.google.com/business/answer/3474122
- Tiện nghi lưu trú: https://support.google.com/business/answer/9177958
- Xếp hạng địa phương: https://support.google.com/business/answer/7091
- LocalBusiness: https://developers.google.com/search/docs/appearance/structured-data/local-business
