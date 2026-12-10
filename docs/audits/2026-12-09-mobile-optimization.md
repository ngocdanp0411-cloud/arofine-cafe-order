# AROFINE — tối ưu điện thoại, 09/12/2026

## Kết quả cần đạt

Khách dùng iPhone dễ tìm món trong menu34món, nhập thông tin và cuộn bảng đặt hàng trên màn hình hẹp hoặc thấp. Giữ thiết kế A, SF Pro Display, logo/mascot, ảnh Lâm Đồng, ảnh ly/bóng gốc, dữ liệu CMS và quyền admin/public. Không thay chế độ menu tham khảo hoặc gửi đơn Messenger.

## Triển khai

- Tìm kiếm cục bộ, không thêm request API: tên/mô tả/nhóm đồ uống, không phân biệt hoa/thường và dấu tiếng Việt, xử lý Đ/đ. Kết hợp nhóm đã chọn, giữ thứ tự CMS, không đổi dữ liệu gốc.
- Ô có nhãn, input16px, nút xóa44px, đếm kết quả bằng status, thông báo rỗng và trạng thái tải/lỗi. Input chỉ bật khi menu tải được; Search không submit điều hướng và blur để đóng bàn phím.
- Ghim chung tìm kiếm/nhóm trên mobile; màn hình thấp cho toolbar cuộn theo trang. Giữ ảnh không nền và các kích thước chạm đã chốt.
- Sheet mobile dùng chiều cao/vị trí visualViewport để thích ứng bàn phím phủ hoặc viewport resize, xử lý offsetTop khi browser pan. Geometry có kiểm tra hữu hạn và không thay khi pinch zoom. Màn hình thấp bỏ footer sticky; thiết bị không hover bỏ hiệu ứng hover dịch/zoom.
- Kiểm tra844×390, pointer coarse trên bản24 cho thấy logic viewport bị tắt do giới hạn760px. Mở rộng riêng phần sheet/viewport cho thiết bị chạm tới1024px, giữ bố cục desktop dùng chuột. Không mở rộng toàn bộ CSS portrait sang desktop.
- Thêm `src/storefront-utils.js` vào build asset map, không kéo thư viện mới hoặc thêm route/admin/API.

## Kiểm chứng mã

`npm run check`, `npm test`45/45, `npm run build`22assets và `git diff --check` đạt. Bốn test mới kiểm tra search tiếng Việt/kết hợp nhóm/thứ tự/không sửa nguồn; geometry bàn phím phủ, resize, pan, số vô hiệu và nhường pinch zoom. Unit test geometry không chứng minh hành vi Safari/iPhone thật.

## Kiểm chứng sau phát hành

Phiên bản cuối **25**, source `33bf71f93ea3aab2a5b6d6300d5df069f473a5ee`, deployment `appgdep_6b19107a712c81918ef80bd05a793139` succeeded. Audience public và environment revision9 giữ nguyên. Bản24 chứa tìm kiếm/viewport portrait, bản25 mở rộng viewport cho touch landscape; không đổi runtime sau bản25.

| Kiểm tra qua UI Chrome responsive | Quan sát |
| --- | --- |
| 320×712 | Không tràn ngang. Tìm “ca phe den” → 1 Cafe Đen; search52px cao, nút xóa79,1×44px. |
| Search có dấu, rỗng, nhóm | “TRÀ MƠ” → 1 Trà Mơ; từ khóa không có món → 0 với hướng dẫn đổi từ/chọn Tất cả. “matcha” → 2 món; chọn Cà phê → 0; chuyển Matcha rồi xóa → 2 món, query rỗng, focus vào ô tìm. Tất cả → 34 món. |
| Search bằng Enter | Ô mất focus, không điều hướng hoặc submit server; chỉ kiểm chứng blur trên Chromium, không chứng minh bàn phím iOS đã đóng. |
| Chọn món từ kết quả ở320px | Cafe Đen M×2 →100.000 ₫; product sheet320×669,3 ởy42,7 trong viewport712px, không tràn ngang. |
| Giỏ/checkout ở320px | Giỏ320×712, tổng100.000 ₫; mở form nhận hàng bình thường. Không nhập dữ liệu khách hoặc submit bản soạn trong lượt này. |
| 360×844, 390×844, 430×844 | Trang và form không tràn ngang. Font search/điện thoại16px. Ở390px chiều cao viewport CSS cập nhật844px. |
| Màn hình thấp430×430 | Class compact bật, biến chiều cao430px; checkout từy0 cao430, không tràn ngang. Đây là viewport thấp, không phải bàn phím ảo. |
| Touch landscape844×390 bản25 | Coarse pointer=true, biến chiều cao390px và compact=true. Giỏ490×390 ởx354/y0; footer static. Checkout650×366,6 ởx97/y23,4, không tràn ngang. |
| Search bản25 | “ca phe den” vẫn trả1 Cafe Đen. Xóa query trở lại34 món. |
| Ghim toolbar390×844 bản25 | Cuộn thực qua Cloud desktop đếnscrollY1800: toolbar top0, cao168px; ô tìm và nhóm vẫn thấy, pageWidth390. |
| Desktop1212×799 bản25 | Toolbar static, biến viewport mobile được gỡ; font search16px, pageWidth1202 (có scrollbar), 34 món, giỏ0 và không mở dialog. |

Viewport được chỉnh bằng DevTools UI và đọc lại từ DOM. Thao tác dùng bàn phím/chuột Cloud desktop, không là test iPhone/Safari thật. Geometry có unit test cho keyboard overlay/resize/pan, nhưng chưa có bằng chứng phần mềm bàn phím iOS, safe area thật, clipboard hoặc gesture touch thật. Có một lần công cụ cố focus nút giỏ phía sau dialog đã mở: đây là sai trình tự thao tác QA, không được báo là lỗi website; tiếp tục trên giỏ hiện có.

Đã dọn giỏ tạm, xóa query, chọn Tất cả, đóng dialog và để tab15 public. Không gọi copy, mở/gửi Messenger, tạo đơn lưu hay thanh toán. HTTP/parity/data check lưu riêng tại `2026-12-09-mobile-deployment-http.json`; không thay CMS/menu, chế độ demo hoặc quyền admin.
