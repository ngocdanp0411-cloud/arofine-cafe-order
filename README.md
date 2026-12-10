# AROFINE · ColdBrew Cà Phê và Trà Đặc sản

Website: **https://arofine-production.vercel.app/**. Link `arofine-cafe-order.vercel.app` tiếp tục dùng qua chuyển hướng sang website chính.

Website chính thức thay bản Next.js cũ trong cùng repository; giữ lịch sử Git. Giao diện A đã duyệt: xanh `#153B74`, kem `#F1F0EA`, logo/mascot và ưu tiên điện thoại.

Khách xem menu, chọn món, giỏ và soạn đơn Messenger không cần ChatGPT. Server tính lại giá, phụ phí và phí giao. Mở Messenger chưa phải gửi hay xác nhận đơn; bản soạn được lưu dưới trạng thái draft. Chủ quán đăng nhập riêng tại `/admin` để quản lý món, giá, ảnh, nội dung nháp/xuất bản, thiết lập và đơn hàng.

## Kiến trúc

Vanilla HTML/CSS/JS, Vercel Node.js 24 tại Singapore, PostgreSQL lưu dữ liệu bền vững trong schema riêng `arofine`. Database role chỉ được CRUD trong schema ứng dụng, không DDL; schema không được expose qua Supabase Data API và vẫn bật RLS. Không dùng SQLite hay filesystem tạm của Vercel để lưu dữ liệu production.

Mật khẩu chủ quán được băm scrypt, phiên HttpOnly/Secure có hạn 12 giờ, kích hoạt một lần. Đổi mật khẩu thu hồi phiên cũ. Header định danh giả và maintenance key từ trình duyệt không cấp quyền. Admin HTML, script, API và bản nháp được bảo vệ ở server; không nằm trong `public/`.

Ảnh tải lên tối đa 4 MB, lưu bytea trong schema riêng, phục vụ qua `/media/:id` với cache immutable. Khi thư viện tăng lớn có thể thay adapter bằng object storage mà giữ URL và giao diện.

## Phát triển và kiểm tra

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
```

Local dùng SQLite và `.local/media`. `LOCAL_DEV_AUTH=1` chỉ cấp quyền chủ quán khi truy cập loopback localhost, không dùng trên Vercel. Đăng nhập mật khẩu production đi qua adapter Vercel và PostgreSQL.

Test gồm giá, idempotency, trạng thái đơn, quyền quản trị, CMS, upload, cấu trúc HTML và tiện ích mobile. Test Vercel chạy PostgreSQL qua PGlite để kiểm tra role/RLS, transaction rollback, cookie, kích hoạt, đổi mật khẩu và cách ly đơn của hai khách. Test tự động không thay kiểm tra Safari trên iPhone thật.

## Triển khai

Xem [hướng dẫn Vercel](docs/VERCEL-DEPLOYMENT.md). Biến server-only: `AROFINE_SESSION_SECRET`, `AROFINE_SETUP_TOKEN_SHA256` và kết nối DB. Bản triển khai hiện tại dùng `AROFINE_DB_GATEWAY_URL` + `AROFINE_DB_GATEWAY_TOKEN`; cũng hỗ trợ `DATABASE_URL` trực tiếp khi có transaction pooler phù hợp. Không đưa credential vào Git, frontend, log hay biến `NEXT_PUBLIC_*`.

Build chỉ đưa font/ảnh runtime và robots vào `public/`. Preview/deployment URL giữ bảo vệ Vercel; canonical production domain dành cho khách công khai. Admin luôn yêu cầu mật khẩu riêng.

## Nội dung

Menu và 33 ảnh tham khảo THAIYEN theo yêu cầu chủ quán, chưa phải menu bán thật AROFINE. Giữ demo mode đến khi có menu và thông tin vận hành chính thức. Hero là ảnh thật 1500m Coffee/Pexels tại Lâm Đồng, không tuyên bố là nông trại AROFINE. Xem nguồn asset trong `docs/`.

`data/deployment-catalog.json` chỉ chứa catalog, nội dung đã xuất bản và thông tin ảnh công khai. Đơn cũ, bản nháp chưa xuất bản, password, session và credential không commit. Seed chỉ chạy với database mới hoàn toàn trống và từ chối ghi đè dữ liệu chủ quán.

Các audit cũ trong `docs/` ghi lịch sử ChatGPT Sites; hướng dẫn Vercel là chuẩn cho repository này. Raw source ClaudeKit có bản quyền không được đóng gói vào repository công khai.

Database production đã được tạo riêng trong DAN ở Singapore. Vercel kết nối qua HTTPS server-to-server đến Edge Function `arofine-database`, xác thực bằng khóa riêng. Hàm khởi tạo đọc credential từ Vault rồi đóng kết nối bootstrap; mọi truy vấn ứng dụng dùng role hạn chế `arofine_runtime`. Khóa và Vault không nằm trong frontend/Git. Không có API SQL công khai cho trình duyệt.

## GitHub và tự triển khai

Nhánh `main` của repository này là nguồn production. Vercel project `arofine-production` đã liên kết chính thức với GitHub; push lên `main` sẽ tự build và triển khai. Nhánh/PR dùng preview có bảo vệ. Không seed lại database khi build/deploy. Project `arofine-cafe-order` cũ chỉ phục vụ chuyển hướng; cấu hình nằm trong `deploy/legacy-redirect/`.
