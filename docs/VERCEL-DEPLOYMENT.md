# Triển khai AROFINE lên Vercel

Repository duy nhất: `ngocdanp0411-cloud/arofine-cafe-order`. Thay bản cũ bằng commit bình thường, giữ lịch sử khôi phục. Không xóa repository không thuộc AROFINE.

Vercel production project `arofine-production`, team `ngocdanp0411-clouds-projects`, Node.js 24, functions `sin1`. Giữ SSO cho preview và deployment URL; canonical production domain mở công khai. Admin của ứng dụng luôn yêu cầu mật khẩu riêng.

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


## Kết nối đang dùng: HTTPS server-to-server

Project Supabase: `arofine-production`, ref `cuukdaaccbgddmsqgkdg`, tổ chức DAN, Singapore. Schema và RLS đã áp dụng. Supabase không cấp thông tin transaction pooler qua kết nối công cụ hiện có, nên bản này dùng HTTPS transport thay cho việc đoán hostname.

- Source: `supabase/functions/arofine-database/`, `server/database-gateway.mjs`, `server/gateway-client.mjs`, `server/database-wire.mjs`.
- Function kiểm tra Bearer secret riêng (SHA-256 so sánh hằng thời gian), chỉ nhận POST JSON có giới hạn. Vì tự xác thực API key nên `verify_jwt=false`; không dựa vào anon/publishable key để cấp quyền database.
- Bootstrap chỉ đọc đúng credential Vault `arofine_runtime_password` và hash trong `arofine.gateway_configuration`, rồi đóng kết nối. SQL của ứng dụng chạy bằng LOGIN role hạn chế. Role không đọc Vault, auth hoặc cấu hình gateway; không có DDL/CREATEROLE/BYPASSRLS.
- `AROFINE_DB_GATEWAY_TOKEN` chỉ đặt trong Vercel environment; hash nằm trong bảng riêng có RLS và không cấp quyền cho client/runtime. Không commit khóa, không đưa vào browser, không CORS cho browser và không log SQL/parameters.
- Mỗi D1-compatible batch được gửi một lần và chạy trong transaction PostgreSQL thật. Binary dùng wire format riêng; gateway body tối đa 12 MB để seed 34 ảnh trong một transaction. Upload của chủ quán qua Vercel vẫn tối đa 4 MB.
- Gateway được gọi tại Singapore bằng `x-region`; khi region lỗi cần chủ hạ tầng chủ động đổi vùng hoặc dùng direct pooler. Mỗi instance tối đa 3 connection, statement timeout 15 giây; HTTP timeout 25 giây.
- Seed qua transport: gọi `seedPostgres` trong `scripts/seed-postgres.mjs` với `createGatewayDatabase`, không cần xuất password của postgres. Script CLI hỗ trợ `DATABASE_URL` là lựa chọn khác.
- Rotate key: thay hash trong cấu hình riêng, cập nhật secret Vercel, redeploy gateway để làm mới cache bootstrap và redeploy website. Rotate DB password đồng thời cập nhật Vault rồi redeploy gateway. Không cấp key này cho khách; nó có quyền đọc/ghi dữ liệu ứng dụng tương đương credential DB.


## GitHub automation (10/12/2026)

- Canonical repository: `ngocdanp0411-cloud/arofine-cafe-order`, branch `main`.
- Approved migration merged through PR #1; legacy Next.js files are replaced at HEAD, while Git history remains recoverable.
- Git-linked Vercel project: `arofine-production` (`prj_BeZQUsodSJT5QuDvN6PrUV0ey5Jq`), Node.js 24 / Singapore. Production: `https://arofine-production.vercel.app/`.
- Pushes to `main` trigger Vercel production deployment; previews keep Vercel protection and application owner checks.
- Previous manual project `arofine-cafe-order` (`prj_9h4il9rpK2tAkz4tyBvf8Ua1fjMF`) keeps the old customer URL through a permanent redirect, preserving paths. Its minimal source is `deploy/legacy-redirect/`; it does not deploy this repository automatically.
- Production DB, media, CMS, owner account and session secrets are preserved across the hosting switch. No data seed runs in a deployment.
- The separate private repository `arofine-cafe` was backed up before any cleanup. It contains older branches and Grab catalogue/brand notes. Do not permanently delete it without a concrete owner-approved target and retained backup.
