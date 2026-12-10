# Rà trải nghiệm đặt món trên điện thoại — 10/12/2026

Trang khách: https://arofine-production.vercel.app/. Mobile là chuẩn duyệt trước desktop, áp dụng xuyên suốt tìm món → chọn tùy chọn → giỏ → nhập thông tin → xem lại nội dung Messenger.

## Lỗi quan sát được và cách sửa

- Khi cuộn popup chọn món hoặc checkout xuống dưới, nút đóng tuyệt đối cuộn khỏi vùng nhìn. Chuyển nút vào một thanh ghim có vùng nền riêng trong chính dialog, giữ được cả thao tác chạm và focus hiện hành. Chừa khoảng cuộn phía trên cho ô đang nhập và giảm khoảng cuộn dư ở vùng nhìn thấp; kiểm tra ô nhập không bị nút đóng đè và có thể cuộn tới nút xem lại khi fixture bàn phím còn mở. Áp dụng cho chi tiết món, giỏ, checkout và lịch sử.
- Các nút chữ ngắn “Menu”, “V60”, “Xóa” có vùng chạm rộng khoảng 34–39px. Nâng tối thiểu lên 44px, giữ nhãn và hình ảnh.
- Điện thoại xoay ngang vượt 760px rơi vào một số quy tắc desktop: “Quay lại giỏ hàng” cao 32px và sửa/xóa món cao 40px. Bổ sung kích thước chạm cho thiết bị con trỏ thô tới 1024px.
- Chữ trong ô xem lại đơn còn 14px khi xoay ngang; thống nhất 16px để đọc nội dung đặt hàng dễ hơn.
- Chừa chỗ riêng cho nút đóng bên cạnh nhãn bước checkout dài. Không thay bản nháp CMS, menu, giá, ảnh hay phương thức nhận hàng.

## Phạm vi kiểm tra

Playwright 1.58.2 điều khiển các trình duyệt kiểm thử độc lập: Chromium 156 trên Linux và WebKit 26.0 trên Linux. Các khổ dọc 320×640, 360×740, 390×844, 430×932; ngang 844×390; tablet chạm 1024×600; desktop đối chiếu 1440×900. Có xoay viewport trong khi checkout đang mở. Không phải Safari/iOS hoặc Chrome/Android chạy trên điện thoại vật lý.

Quan sát ảnh chụp và tương tác: đọc tên/giá dài, tìm tiếng Việt không dấu, xóa tìm kiếm, mở món, đổi số lượng, thêm giỏ, giỏ, nhập thông tin, xem lại và quay lại sửa. Kiểm tra tràn ngang, kích thước trường nhập, khả năng bấm nút đóng sau khi cuộn, vùng chạm và giữ dữ liệu form. Ảnh vẫn contain, giữ ly và bóng gốc; “Tùy chọn” nằm ngoài ảnh.

Mô phỏng bàn phím bằng fixture visualViewport thu vùng nhìn còn tối đa 360px, giữ layout viewport ban đầu, rồi khôi phục. Kiểm tra dialog nằm trong vùng nhìn và tiếp tục cuộn được. Đây là kiểm tra cơ chế CSS/JS, chưa xác minh bàn phím hệ điều hành, thanh trình duyệt động, safe area phần cứng hay autofill trên máy thật.

Trong môi trường này, trình duyệt kiểm thử không nhận CA proxy nội bộ. Các tài nguyên cùng origin được chuyển tiếp nguyên phản hồi qua Node với TLS và chứng chỉ môi trường vẫn được xác minh; không tắt xác minh HTTPS. Không sử dụng trình duyệt người dùng, cookie đăng nhập cá nhân hoặc vượt trang đăng nhập.

Luồng dùng cấu hình production hiện tại: menu minh họa và nhận tại quán. POST tạo bản soạn `/api/orders` bị chặn trong từng browser context kiểm thử bằng phản hồi 401 để ứng dụng dùng nhánh xem trước đã hỗ trợ. `/api/checkout/preview` gọi máy chủ thật. Không lưu đơn kiểm thử, không mở/gửi Messenger và không ghi CMS hay dữ liệu quản trị. Kiểm thử này không thay cho nghiệm thu lưu đơn hoặc gửi tin thật.

## Kiểm tra và giới hạn

`npm run check`, 47 bài `npm test` và `npm run build` đạt. Kết quả trình duyệt sau bản sửa được ghi riêng trong JSON đi kèm. Rà sơ bộ desktop nhằm phát hiện tràn bố cục; chuẩn 44×44 trong ma trận này áp dụng cho các context thiết bị chạm.

Chưa có smartphone vật lý kết nối với phiên làm việc. Safari/iPhone và Chrome/Android thật, bàn phím hệ điều hành, chuyển ứng dụng Messenger và safe area phần cứng còn cần nghiệm thu trên thiết bị thật. Không có một mẫu máy đại diện cho toàn bộ khách hàng; những lần nghiệm thu sau tiếp tục dùng ma trận màn hình/trình duyệt và mở rộng theo dữ liệu sử dụng thực tế.
