# Triển khai AROFINE lên Vercel

Repository duy nhất: `ngocdanp0411-cloud/arofine-cafe-order`. Thay bản cũ bằng commit bình thường, giữ lịch sử khôi phục. Không xóa repository không thuộc AROFINE.

Vercel project `arofine-cafe-order`, team `ngocdanp0411-clouds-projects`, Node.js 24, functions `sin1`. Giữ SSO cho preview và deployment URL; canonical production domain mở công khai. Admin của ứng dụng luôn yêu cầu mật khẩu riêng.

## Database và dữ liệu

1. Tạo database riêng ở Singapore. Không dùng lại project Supabase khác. Công cụ yêu cầu chọn tổ chức trước khi tạo; nếu phát sinh phí phải báo mức phí và được chủ quán đồng ý.
2. Tạo LOGIN role `arofine_runtime` bằng mật khẩu ngẫu nhiên, không superuser/createdb/createrole. Áp dụng `db/postgres-schema.sql` bằng vai trò migration. Không expose schema `arofine` qua Data API. Kiểm tra RLS và grants sau migration.
3. Lấy đúng transaction pooler URL từ Connect của project, user `arofine_runtime.<project-ref>`, port 6543, TLS. Không đoán hostname hay dùng role postgres cho ứng dụng. Driver đã tắt prepared statements, giới hạn 3 connection mỗi instance.
4. Cấu hình `DATABASE_URL` phía server, chạy `node scripts/seed-postgres.mjs`. Script kiểm tra database trống và seed nguyên transaction, gồm 37 bản ghi món, 34 ảnh và nội dung đã xuất bản. Chỉ món đang bật xuất hiện cho khách.
5. Chuyển riêng đơn cũ và bản nháp từ sao lưu bảo mật, không đưa vào Git. Đối chiếu số dòng, phiên bản nội dung và hash ảnh. Giữ Sites cũ cho đến khi nghiệm thu để tránh mất dữ liệu/gián đoạn.

## Secret và chủ quán

- `AROFINE_SESSION_SECRET`: ít nhất 32 byte ngẫu nhiên để ký định danh khách. Phiên admin dùng token ngẫu nhiên, chỉ lưu bản băm trong DB.
- `AROFINE_SETUP_TOKEN_SHA256`: SHA-256 của khóa kích hoạt ngẫu nhiên 32 byte. Chỉ bản băm nằm trong environment; khóa gốc bàn giao riêng cho chủ quán.
- Mở `/admin/setup#key=<khóa>`, tự đặt mật khẩu từ 12 ký tự. Fragment được xóa khỏi lịch sử khi mở, không gửi trong URL request/referrer. Không gửi mật khẩu vào chat.
- Kích hoạt chỉ dùng một lần, không ghi đè tài khoản đã tồn tại. Đăng nhập tại `/admin/login`. Thiết lập có đổi mật khẩu; thay mật khẩu thu hồi phiên cũ. Đăng xuất thu hồi phiên hiện tại.
- Mất mật khẩu: chủ hạ tầng cần reset có kiểm soát trong DB và thu hồi phiên. Không có reset công khai bằng email chưa xác minh.

## Kiểm tra trước khi công bố

- Check, test và build thành công; build/Git không chứa credential, `.local`, raw ClaudeKit.
- Canonical production domain mở ẩn danh không yêu cầu ChatGPT/Vercel. Preview vẫn bảo vệ.
- Khách xem menu/ảnh, chọn món và Messenger; đơn lưu draft, không tự xác nhận/đã thanh toán. Không gửi đơn kiểm thử đến Messenger trong QA.
- Hai trình duyệt không đọc được đơn của nhau. Header giả không mở admin. Chưa đăng nhập `/admin` chuyển tới `/admin/login`; API/script quản trị bị từ chối.
- Owner đăng nhập, sửa nháp, preview/xuất bản, chỉnh món/giá, tải ảnh, đăng xuất rồi kiểm tra quyền.
- Kiểm tra Safari iPhone thật: ảnh rõ, không tràn ngang, popup/keyboard/safe area, vùng chạm. PGlite hay viewport giả lập không phải kiểm tra thiết bị thật.
- Chỉ tắt demo mode khi có menu thật và thông tin quán được xác nhận.

## Vận hành

Theo dõi quota/chi tiêu Vercel và database. Free tier có thể pause khi ít sử dụng; chọn gói phù hợp trước vận hành liên tục. Không log số điện thoại, địa chỉ, password hoặc connection URL. Sao lưu trước migration. Git redeploy giữ dữ liệu CMS, không tự seed trong build/mỗi request.
