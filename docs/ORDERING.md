# Luồng đặt đơn AROFINE

Tham chiếu hành vi đã quan sát trực tiếp ở https://madbrewhomemade.site/ ngày 04/12/2026. Đã xem tùy chọn size, độ ngọt, độ đậm, topping, số lượng, sửa món trong giỏ, form giao hàng, phương thức thanh toán và nút gửi qua Messenger. Không nhập thông tin cá nhân hay gửi đơn cho MadBrew.

## Khách đặt như thế nào?

1. Trong Menu, mở món, chọn size và đường; chọn thêm độ đậm/topping nếu món có. Giá thay đổi theo tùy chọn và số lượng.
2. Thêm vào giỏ. Thanh giỏ ở cuối màn hình hiện số ly và tiền món.
3. Mở giỏ để sửa món, tăng/giảm số lượng hoặc xóa. Bấm Tiếp tục đặt hàng.
4. Điền tên, điện thoại, cách nhận, địa chỉ nếu giao hàng, giờ nhận mong muốn và ghi chú. Tiền mặt được chọn mặc định; chuyển khoản chỉ hiện nếu quán đã cấu hình.
5. Bấm Xem lại nội dung đơn. Server tính lại toàn bộ giá và kiểm tra menu hiện hành. Nếu món/topping vừa đổi, khách cần chọn lại.
6. Kiểm tra nội dung rồi bấm Sao chép đơn & mở Messenger. Trong Messenger, khách dán nội dung và tự bấm Gửi. Nếu trình duyệt chặn clipboard hoặc popup, dùng nội dung đã chọn để sao chép thủ công và liên kết Mở Messenger.
7. Quán xác nhận món, thời gian và phí giao qua chat. Website chưa tự xác nhận đơn hoặc thanh toán.

## Chủ quán chuẩn bị gì?

| Mục                                    | Chỗ nhập           | Khi chưa có                     |
| -------------------------------------- | ------------------ | ------------------------------- |
| Link nhận đơn Messenger                | /admin → Thiết lập | Chỉ xem/sao chép, không mở chat |
| Menu, giá M/L, topping và độ đậm       | /admin → Menu      | Giữ nhãn minh họa               |
| Địa chỉ, điện thoại, giờ mở cửa        | /admin → Thiết lập | Chưa đủ điều kiện mở bán thật   |
| Cách nhận và phí giao                  | /admin → Thiết lập | Giao hàng đang tắt mặc định     |
| Ngân hàng, số tài khoản, chủ tài khoản | /admin → Thiết lập | Chỉ tiền mặt                    |

Không sao chép số điện thoại, page, ngân hàng hoặc khuyến mãi của MadBrew. Các tùy chọn trong menu thử là ví dụ, cần thay bằng menu AROFINE chính thức.

## Duyệt trước khi mở bán

- Kiểm tra trên điện thoại và desktop: chữ dễ đọc, cửa sổ cuộn được, không tràn ngang, thanh giỏ không che nút quan trọng.
- Chọn nhiều size/đường/topping; giá đơn vị cộng topping rồi nhân số lượng đúng. Sửa món trong giỏ vẫn giữ đúng lựa chọn.
- Kiểm tra giỏ trống, xóa món, giới hạn 20 ly mỗi tổ hợp, 25 dòng và 100 ly mỗi đơn.
- Kiểm tra nhận tại quán, giao hàng khi bật, địa chỉ bắt buộc khi giao; phí giao được ghi rõ là dự kiến.
- Kiểm tra xem lại đơn, sửa thông tin, chọn chuyển khoản, thay đổi menu giữa lúc khách đang đặt.
- Kiểm tra copy/paste bằng thao tác thật và link mở đúng hộp chat AROFINE. Không gửi đơn thử cho quán khác.
- Chỉ chuyển bản soạn `draft` thành `confirmed` sau khi thật sự thấy tin nhắn của khách.

Giới hạn hiện tại: chưa có tìm kiếm địa chỉ/định vị tự động, tích hợp giao vận hoặc webhook Messenger. Cần kiểm tra layout, clipboard và popup bằng trình duyệt trước mở bán; kiểm thử API không thay thế bước này.
