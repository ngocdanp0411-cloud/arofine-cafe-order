# Trang quản trị AROFINE

**Địa chỉ:** https://arofine-homepage-ab-review.kh-ng-gian-l-8919.chatgpt.site/admin

Đăng nhập bằng tài khoản ChatGPT chủ website đã được cấp quyền admin. Đây là trang riêng: khách không nhận được giao diện quản trị, mã quản trị, thư viện ảnh hay bản nháp kể cả khi biết đường dẫn. Server kiểm tra quyền ở cả trang và API. Không có mật khẩu mặc định hoặc secret nhúng trong trình duyệt.

## Sửa món và giá

Vào **Menu**, chọn món hoặc **Thêm món**. Anh có thể sửa tên, nhóm, mô tả, giá M/L, ảnh, thứ tự, độ đậm, topping và giá cộng thêm. Bấm **Lưu món** để áp dụng ngay lên menu khách.

**Ẩn món khỏi website** sẽ tắt trạng thái hiển thị, giữ lại món trong quản trị. Muốn bán lại, bật **Đang bán / hiển thị** rồi lưu. Đơn đã tạo vẫn giữ snapshot tên, giá và topping lúc đặt.

## Sửa tiêu đề, chữ và ảnh website

Vào **Nội dung website**. Các trường được chia theo Thương hiệu & tìm kiếm, Đầu trang, Menu & dải chữ, Khoảnh khắc, Về chúng mình và Cuối trang. Anh có thể sửa logo, ảnh, mô tả ảnh, tiêu đề, đoạn giới thiệu, nhãn nút, mô tả tìm kiếm và bật/tắt các khối nội dung tùy chọn. Bảng màu A đã duyệt được giữ làm nền tảng thiết kế.

1. Sửa nội dung và bấm **Lưu bản nháp**. Khách chưa thấy thay đổi.
2. Bấm **Xem bản đã lưu** để xem bản nháp trên website. Chỉ admin mở được bản xem trước.
3. Bấm **Xuất bản lên website** khi nội dung đã đúng. Khách thấy bản mới khi tải lại trang.

**Lấy lại nội dung đang hiển thị** tạo bản nháp từ nội dung đang xuất bản; sau đó anh có thể sửa hoặc xuất bản lại. Đây không phải lịch sử phiên bản vô hạn. Nếu hai cửa sổ cùng sửa, server chặn bản lưu cũ để tránh ghi đè thay đổi mới.

## Đổi ảnh

Có thể chọn ảnh ngay trong form món/nội dung hoặc vào **Thư viện ảnh → Tải ảnh lên**. Nhận PNG, JPEG và WebP tối đa 5 MB. Ảnh lưu trên kho R2 của dự án, không phụ thuộc bộ nhớ trình duyệt.

Trong thư viện, sao chép đường dẫn ảnh và dán vào trường ảnh cần dùng. Ảnh mới chỉ xuất hiện trên trang khách sau khi anh lưu món hoặc xuất bản nội dung. Ảnh cũ được giữ lại để các nội dung đang sử dụng không bị hỏng.

## Đơn hàng và thiết lập

- **Đơn hàng:** xem thông tin nhận, món, giá và lịch sử; chuyển trạng thái sau khi kiểm tra tin nhắn Messenger. `draft` chỉ là bản soạn, không có nghĩa khách đã gửi chat.
- **Thiết lập:** bật/tắt nhận đơn, chế độ thử, nhận tại quán/giao hàng, phí giao, thông tin quán, link Messenger và tài khoản chuyển khoản.
- Link Messenger đã cấu hình: `https://m.me/arofinecoffee`. Chưa có xác minh thanh toán tự động.

Trang quản trị không cấp quyền truy cập hạ tầng, mã nguồn, credentials hoặc thay đổi audience của Sites. Quyền admin ứng dụng hiện do allowlist email phía server quyết định. Chỉ cấp cho tài khoản chủ website; khách không thể tự khai là admin trong trình duyệt.

## Xác minh

35 kiểm thử tự động đạt, gồm bảo vệ HTML/JS/API, bản nháp và xuất bản, chống ghi đè, escape nội dung, kiểm tra upload, lưu nội dung/ảnh qua khởi động lại, cùng các kiểm thử đơn hàng. Chưa xác minh thao tác giao diện bằng phiên đăng nhập chủ quán trong browser kiểm thử; cần duyệt giao diện, upload và xem trước trên điện thoại/desktop trước mở bán.
