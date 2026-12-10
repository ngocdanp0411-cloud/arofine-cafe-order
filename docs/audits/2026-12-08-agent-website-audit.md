# Kiểm tra website AROFINE — 08/12/2026

Website: https://arofine-homepage-ab-review.kh-ng-gian-l-8919.chatgpt.site/

**Kết quả:** Chưa phát hiện lỗi chặn khách chọn món và chuẩn bị nội dung đặt hàng, hoặc lỗi lộ trang quản trị trong phạm vi đã kiểm tra. Có một điểm UX nhỏ cần chỉnh. Chưa đủ bằng chứng để duyệt hoàn tất trải nghiệm điện thoại.

## Phát hiện cần chỉnh

### P3 — Hướng dẫn sao chép dự phòng chỉ phù hợp bàn phím máy tính

- Vị trí: `src/app.js:430–434`.
- Khi `navigator.clipboard.writeText()` bị trình duyệt từ chối, ứng dụng chọn nội dung rồi yêu cầu khách nhấn `Ctrl+C` / `⌘C`. Khách dùng điện thoại không có thao tác tương ứng rõ ràng.
- Đây là vấn đề nội dung hướng dẫn đã xác nhận từ mã nguồn đang chạy; **không phải kết luận rằng chức năng clipboard đang lỗi trên điện thoại**. Chưa chủ động gây lỗi clipboard trong browser.
- Đề xuất: hướng dẫn “Chạm và giữ nội dung → Chọn tất cả → Sao chép”, đồng thời giữ hướng dẫn phím tắt cho máy tính và đường dẫn mở Messenger thủ công.
- Cách nghiệm thu: trên Safari iPhone và Chrome Android, kiểm tra nhánh sao chép tự động thất bại và xác nhận khách vẫn sao chép, mở Messenger, dán được nội dung.

## Đã kiểm tra trực tiếp trên website

Browser thực tế: Chrome Cloud, **1170 × 757 CSS px**. Chiều rộng nội dung bằng chiều rộng viewport tại các trạng thái đã đo, không có tràn ngang trên kích thước này.

| Hạng mục | Bằng chứng quan sát |
| --- | --- |
| Khách chưa đăng nhập | Mở được trang và menu trực tiếp, không gặp yêu cầu đăng nhập ChatGPT. |
| Chọn món | Mở Cafe Đen; chọn size L 65.000đ, ít đường, số lượng 2; nút thêm cập nhật thành 130.000đ. |
| Giỏ hàng | Hiện đúng size, độ ngọt, số lượng và tổng 130.000đ. |
| Sửa món | Mở lại giữ đúng lựa chọn; giảm còn 1; giỏ cập nhật thành 65.000đ. |
| Checkout | Mở form có nhãn tên/số điện thoại, nhận tại quán và tiền mặt. Giao hàng bị vô hiệu hóa theo cấu hình hiện tại. |
| Bản soạn Messenger | Dữ liệu kiểm tra giả lập tạo bản soạn `[ĐƠN THỬ — KHÔNG GIAO]`, đúng Cafe Đen L/ít đường ×1, tổng dự kiến 65.000đ. Có thông báo rõ chưa gửi đến quán, chưa lưu lịch sử tài khoản và phải dán/bấm Gửi trong Messenger. |
| Handoff | Hiện nút sao chép/mở Messenger, sao chép riêng và liên kết `https://m.me/arofinecoffee`. Không bấm các nút sao chép/mở hoặc gửi tin. |
| Ảnh sản phẩm | Bộ lọc Trà trái cây trả về 4 món, cả 4 ảnh tải được. Nền ảnh CSS trong suốt; riêng Trà Mơ dùng `multiply` như thiết kế hiện tại. |
| Dọn dữ liệu kiểm tra | Xóa giỏ tạm, xác nhận giỏ trống, tổng 0đ và nút checkout bị vô hiệu hóa. Trả bộ lọc về Tất cả. |

Luồng khách ẩn danh được kiểm tra tới **bản soạn sẵn sàng chuyển Messenger**. `/api/checkout/preview` chuẩn bị báo giá; client thử lưu `/api/orders`, nhận 401 đối với khách ẩn danh rồi giữ bản soạn (`src/app.js:379–406`). Không tạo đơn lưu trữ, không thanh toán, không gửi tin nhắn.

## Quyền riêng tư và đối chiếu phiên bản

Kết quả HTTP ẩn danh của agent điều phối nằm trong [2026-12-08-http.json](2026-12-08-http.json):

- Trang chủ, menu, nội dung và session trả 200; session `signedIn=false`, `isAdmin=false`.
- `/admin`, `/admin.js`, preview, 5 API quản trị và `/api/orders` trả 401 với `no-store`.
- `/.env` và đường dẫn thử tới skill có bản quyền trả 404.
- Trang có CSP giới hạn script/style cùng nguồn, `nosniff`, referrer `same-origin`.

[2026-12-08-source-parity.json](2026-12-08-source-parity.json) xác nhận `app.js`, `styles.css`, `refinements.css`, `mobile.css` đang chạy trùng byte với source. HTML có `lang=vi`, viewport đúng cấu hình, không có ID trùng hoặc liên kết neo hỏng.

Kiểm tra source cũng ghi nhận radio/fieldset cho lựa chọn món, nhãn form, nhãn đóng dialog và vùng trạng thái `aria-live`. Đây là kiểm tra cấu trúc, không thay thế kiểm tra bằng công nghệ hỗ trợ.

## Phạm vi chưa được xác minh

- **320/360/390/430 px, bàn phím điện thoại, safe area, xoay màn hình:** browser được cấp không có API đổi viewport/emulation; không gọi việc xem desktop là kiểm thử mobile. Cần chạy thực tế trước khi duyệt trải nghiệm điện thoại.
- Chưa kiểm tra đăng nhập bằng tài khoản chủ quán, sửa món/giá/tiêu đề và xuất bản CMS trong phiên admin. Chỉ kiểm tra rào chặn khách ẩn danh và đọc source kiểm soát quyền.
- Chưa kiểm tra clipboard thật, chuyển sang ứng dụng Messenger và gửi tin thật; chưa kiểm tra tương thích Safari/Android.
- Menu hiện có 34 món tham chiếu THAIYEN, 33 ảnh, `demo_mode=true`. Đây là trạng thái demo đã ghi nhận trong PRODUCT.md, không ghi thành lỗi mới. Chưa duyệt website để nhận đơn kinh doanh thực tế.
- Không chạy lại suite 41 test đã được điều phối xác nhận trước audit; không có thay đổi runtime nên không mở rộng test ngoài phạm vi kiểm tra này.

Không thay đổi mã nguồn chạy, cấu hình, quyền truy cập hoặc dữ liệu quản trị. File này chỉ ghi nhận kết quả kiểm tra.
