# AROFINE · Thiết kế hiện hành 07/12/2026

Đã áp dụng sâu hơn ba repo đã ghim, trong hệ nhận diện A được chủ thương hiệu duyệt. Hướng thiết kế: ảnh đồ uống và màu xanh làm điểm nhận ra, chữ lớn có thứ bậc, đồ họa phụ tiết chế.

- Hero xanh, chữ kem, ảnh ba ly giữ toàn khung 3:2. Các nhãn phụ chuyển sau tiêu đề/hàng thông tin cuối; không đổi copy đã xuất bản.
- Bộ lọc menu dùng trạng thái nền đặc, card món giữ tên/giá/tùy chọn rõ, khoảng cách và responsive được định nghĩa theo cùng hệ.
- Lifestyle phối xanh của ảnh bàn gạch với nền xanh đậm. Story dành vùng riêng cho mascot, closing thu gọn chữ và wordmark theo hệ cột.
- Giữ 49 ID cũ, 10 tên trường, 10 href khác nhau, 55 khóa copy, bốn khóa ảnh, bốn khóa hiển thị. Đủ 69 trường CMS; admin và checkout không đổi logic.

Tiêu chí duyệt thực tế: nhận ra AROFINE từ logo/màu/mascot; hành động xem menu rõ; đọc được tên và giá trên điện thoại; ảnh không cắt mất sản phẩm; nội dung dài vẫn xuống dòng; focus rõ; luồng Messenger nói đúng việc khách phải tự gửi. Hướng chụp thật cần giữ ánh sáng tự nhiên, bề mặt xanh và ly hiện rõ; không nhận ảnh concept là hàng thật.

Đã qua 37 test, syntax check, CSS parse và Worker build. Tính tương phản từ token màu: kem/xanh A 9.63:1; xanh phụ/kem 4.56:1; mực phụ/kem 7.56:1. Đây là kiểm tra giá trị token, không phải đo pixel render.

Audit mới trong docs/design-audit/*2026-12-07*: taste copy 0 FAIL, 1 WARN về số nhãn phụ; Impeccable tám cảnh báo nguồn; Hallmark 70 FAIL, 309 REFLEX, 12 WARN. Không tuyên bố all-pass. Cảnh báo gồm palette kem đã duyệt, CSS cũ bị override, wrapper có gutter ở shell con, nhãn CMS được giữ và các quy tắc recipe. Sau audit đã đổi chữ phụ trên xanh sang kem để rõ hơn. Không sửa JSON để làm xanh kết quả.

Sites preview vẫn lỗi relay 4173 và đã dừng. Chưa xác minh bằng browser desktop/mobile, clipboard/popup hay form quản trị. Không chạy render gate/headless của repo qua một đường khác để vượt lỗi preview. Cần duyệt các mục này trên browser trước mở bán.

---

# AROFINE · Review thiết kế 06/12/2026

Bản tinh chỉnh để phát triển website theo giao diện A đã duyệt. Đây là tài liệu bàn giao thiết kế/web, không thay thế một bộ logo vector gốc hoặc nghiên cứu nhận diện người mua.

## Quyết định để brief và duyệt

| Hạng mục | Chuẩn áp dụng | Cách duyệt |
| --- | --- | --- |
| Màu | Xanh #153B74, kem #F1F0EA, mực #1C1715; xanh phụ pha từ cùng palette | Đúng mã màu; chữ đọc rõ; nút chính dễ thấy |
| Logo/mascot | Dùng artwork chủ thương hiệu đã gửi, không vẽ lại theo recipe của skill | Đúng chữ AROFINE, tóc xoắn, ly và ba tia; không bóp méo |
| Chữ | Bricolage Grotesque cho tiêu đề; Noto Sans cho đọc/thao tác, tự host | Đọc được dấu tiếng Việt; tiêu đề dài không vỡ cột |
| Bố cục | Ảnh thẳng, hệ cột và khoảng cách thống nhất; giữ xanh trong ảnh cạnh khối xanh | Thứ bậc rõ, tránh quá nhiều thủ pháp trang trí |
| Đặt món | Chọn món/tùy chọn, sửa giỏ, nhập thông tin, copy nội dung rồi mở Messenger | Khách hiểu phải tự dán và gửi; draft không bị mô tả là đơn đã xác nhận |
| Admin | Menu, nội dung, ảnh, đơn, thiết lập; nháp/xuất bản tách riêng | Người không có quyền không mở được trang hay API quản trị |

Chữ viền giữ ở một điểm nhấn hero, tiêu đề phụ chuyển chữ đặc. Nút/form có focus, vùng chạm rõ, giá và số lượng dùng chữ số cùng độ rộng. Nội dung không bị giấu khi scroll. Reduced motion tắt animation. Hình concept và giá demo vẫn cần được chủ quán thay bằng menu/ảnh thật trước mở bán.

## Skill và bằng chứng

Nguồn và commit ở `design-skills.lock.json`; bản upstream và license trong `.agents/skills`. Taste-skill và impeccable hỗ trợ nhận xét/tinh chỉnh; hallmark bổ sung audit. Không cài host hook. Skill là công cụ hỗ trợ, không phải chứng nhận thiết kế hay bằng chứng thương hiệu đã có distinctive assets mạnh.

Audit nguồn đã chạy, có findings còn mở trong `docs/design-audit/`. Hallmark báo storefront 70 FAIL, 294 REFLEX, 13 WARN; admin 52 FAIL, 294 REFLEX, 14 WARN tại thời điểm audit. Không có FAIL được báo trực tiếp ở refinements.css, nhưng điều đó không xác nhận cascade đã hoàn toàn đúng khi render. Các nhóm cần đọc theo ngữ cảnh:

- Palette kem, font thương hiệu, eyebrow/copy do CMS quản lý là lựa chọn đã có; giữ theo brief, không đổi chỉ để xóa cảnh báo.
- Audit đọc cả CSS cũ và CSS override, nên tiếp tục báo màu cũ, track `fr`, chữ viền, transition và spacing đã bị override. Chưa dọn toàn bộ CSS nền; không giả lập waiver/all-pass.
- Preview ảnh admin chưa có src được ẩn tới khi có URL hợp lệ. Detector báo ảnh thiếu src nhưng không mô phỏng vòng đời form.
- Nhãn form dùng chung style là chủ đích vận hành; không biến mỗi ô nhập thành một phong cách khác nhau để đạt rubric.
- Không thêm stamp quảng cáo skill vào UI; không áp dụng quy tắc cấm mọi dấu gạch hoặc mọi màu kem lên nội dung đã được duyệt.

Sau audit, trạng thái disabled được bổ sung fill, màu chữ và cursor riêng. Báo cáo giữ nguyên làm bằng chứng thời điểm rà soát, không sửa JSON để làm xanh kết quả.

## Giới hạn duyệt

37 test tự động đạt và build thành công. Đã sửa lỗi cấu trúc HTML do thẻ SVG và thay renderer CMS regex bằng parser tài liệu. Chưa có browser QA tương tác/mobile vì Sites preview relay 4173 timeout. Cần duyệt trên browser: 390px/768px/desktop; tiêu đề dài; chọn/sửa món; keyboard focus/dialog; copy và mở Messenger; đăng nhập và lưu nháp/xuất bản/upload ảnh.

Không khẳng định màu/mascot đã đạt fame, uniqueness hay tăng doanh thu khi chưa có nghiên cứu người mua. Nhất quán nhận diện và khả năng mua thuận tiện là nguyên tắc áp dụng; nghiên cứu distinctive assets/category entry points là công việc riêng cần dữ liệu.
