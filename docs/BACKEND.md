# Backend contract

Giá dùng số nguyên VND. Mọi response dữ liệu riêng tư đặt Cache-Control: no-store. Write API cần Content-Type application/json và X-Arofine-Client: 1; browser gửi Origin cùng domain. API không bật CORS cho domain ngoài.

| API                                | Quyền                          | Mục đích                                                                             |
| ---------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| GET /api/health                    | Cổng Site hiện hành            | Kiểm tra Worker + DB/migrations                                                      |
| GET /api/session                   | Cổng Site                      | Trạng thái đăng nhập/quản trị, không trả secret                                      |
| GET /api/menu                      | Cổng Site                      | Menu đang hiển thị + thiết lập bán hàng                                              |
| POST /api/checkout/preview         | Cổng Site, không cần danh tính | Server tính giá size/topping, tạo nội dung đơn; không ghi đơn                        |
| POST /api/orders                   | User hoặc service bảo trì      | Tạo đơn từ productId/size/sugar/quantity/productVersion; Idempotency-Key 16–80 ký tự |
| GET /api/orders                    | User                           | 50 đơn mới nhất của chính user                                                       |
| GET /api/orders/:id                | Chủ đơn hoặc admin             | Chi tiết, không cho đọc chéo user                                                    |
| GET/POST /api/admin/products       | Admin                          | Xem toàn menu/tạo món                                                                |
| PATCH /api/admin/products/:id      | Admin                          | Sửa món, bắt buộc version                                                            |
| GET /api/admin/orders              | Admin                          | Danh sách, lọc status, phân trang 50                                                 |
| PATCH /api/admin/orders/:id/status | Admin                          | Chuyển trạng thái hợp lệ, bắt buộc version                                           |
| GET /api/admin/orders/:id/events   | Admin                          | Lịch sử trạng thái                                                                   |
| GET/PATCH /api/admin/settings      | Admin                          | Thiết lập chế độ thử, nhận đơn, cách nhận, phí giao, thông tin quán                  |
| POST /api/admin/bootstrap          | Admin                          | Nạp 3 món minh họa + mặc định, không ghi đè                                          |

Status: 400 malformed JSON/key, 401 chưa đăng nhập, 403 thiếu quyền/origin, 404 không thấy, 409 dữ liệu vừa đổi hoặc chuyển trạng thái sai, 413 payload >32KiB, 415 content type sai, 422 validation, 429 quá giới hạn, 503 chưa nối DB.

## Tính nhất quán

Đơn lưu price/name snapshot. Client gửi version menu; server kiểm tra lại giá, active flag, version và thiết lập trong điều kiện INSERT cùng batch. Nếu giá hoặc thiết lập đổi giữa đọc và ghi, không tạo đơn, yêu cầu khách kiểm tra lại.

UNIQUE(owner_id, idempotency_key) và fingerprint payload chống trùng khi retry/concurrent. Key có payload khác trả 409. Client giữ cùng key khi retry mạng trong trang hiện tại. Sau reload, nên xem Đơn của tôi trước khi tạo lại; contact không được lưu trên localStorage.

Cập nhật trạng thái có version và last_event_id ngẫu nhiên. Batch update + event chỉ ghi event khi update đúng version, tránh lịch sử giả khi request cũ. Không có API xóa đơn; user/admin không vô tình mất audit trail.

## Dữ liệu và vận hành

D1 hosted bền vững qua deployment; local SQLite chỉ là môi trường dev/test. Dữ liệu contact không ghi log ứng dụng hoặc lưu localStorage. Chủ quán cần thiết lập thời gian giữ/xóa dữ liệu phù hợp trước vận hành thật; chưa có job tự xóa hoặc xuất PII hàng loạt.

Admin cần refresh để xem đơn mới; chưa có push notification. Chưa có inventory định lượng, coupon, thanh toán hoặc giao vận tự động. Ảnh món có thể dùng file tải lên R2 hoặc URL HTTPS do admin nhập; server không fetch URL đó. Site vẫn giữ audience cũ; bán công khai cần yêu cầu riêng từ chủ quán.

## CMS và ảnh

- `GET /api/content`: chỉ nội dung đã xuất bản, không draft/actor/email.
- `GET/PATCH /api/admin/content`: admin đọc/lưu toàn bộ bản nháp, bắt buộc `version`, giới hạn JSON 64 KiB.
- `POST /api/admin/content/publish`: admin xuất bản đúng version đã lưu; không nhận payload nội dung khác để né bước lưu.
- `GET /api/admin/media`: thư viện tối đa 100 ảnh mới nhất, chỉ admin.
- `POST /api/admin/media`: admin upload multipart file, giới hạn request 6 MiB, ảnh 5 MiB; chỉ PNG/JPEG/WebP theo bytes, không SVG/HTML. R2 binding `MEDIA` lưu file; D1 lưu metadata.
- `GET/HEAD /media/:uuid`: ảnh marketing đã upload, immutable URL, đúng MIME, nosniff.
- `/admin`, `/admin/`, `/admin.html`, `/admin.js` và `/?preview=1` được kiểm tra quyền ngay trên server. Anonymous 401, user không có quyền 403. Admin HTML và preview no-store/noindex.

CMS lưu draft/published riêng trong D1, optimistic version cho save/publish. Server render title, meta, chữ, ảnh và visibility từ bản published; preview chỉ admin lấy draft. Nội dung là plain text và URL ảnh hợp lệ; escape khi render, không nhận HTML/script tùy ý. Migrations mới thêm bảng, không sửa/xóa đơn hay thiết lập Messenger hiện có.

## Menu tham khảo 07/12/2026

Products thêm `availableSizes` (M/L, tối thiểu một size); client cũ không gửi mặc định M+L. `other` là nhóm đồ uống khác, `imageCrop=none` dùng khi chưa có ảnh thật. Server chặn size không bán khi tính đơn, menu-version guard vẫn bảo vệ khi thay size đồng thời. Admin sửa size và chỉ thấy giá size đang bán.

`GET /api/admin/menu-imports/thaiyen` xem catalog nguồn; `POST` xác nhận `confirmSource: "thaiyen-2026-11-20"` để nạp catalog đã ghim. Admin-only, demo-only, transaction, insert-only cho ID tham khảo, ẩn seed gốc khớp tên/giá. Không reset thiết lập hoặc nội dung. Xem MENU-SOURCE.md.
