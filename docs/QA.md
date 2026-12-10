# QA — cập nhật 04/12/2026

Kiểm tra cú pháp JS và build static đã thực hiện. Font đặt local. A/B chỉ đổi token xanh/kem/đen; dữ liệu và markup chung.

Preview Cloud chưa chạy: sau khi sửa dev server để đọc --port từ CLI, `sites-preview start` vẫn gặp `relay could not open browser port 4173: timed out waiting for relay readiness`. Không dùng browser khác để vượt lỗi relay. Chưa xác minh bằng trình duyệt các tương tác, layout mobile, dialog/focus và so sánh iframe; cần kiểm tra sau khi bản hosted/private sẵn sàng.

Checklist: chuyển A/B và URL; mở/đóng so sánh/Escape; lọc 3 nhóm; xem món; thêm giỏ, tăng/giảm/xóa; không có request đặt hàng; mở ở 390px và desktop; focus bằng Tab; không tràn ngang. Kiểm tra logo tạm, vùng mascot và ghi chú minh họa đều rõ ràng.

## Cập nhật v2

JS syntax/build đạt sau redesign. Đã kiểm tra tham chiếu local và font. Preview nội bộ vẫn lỗi relay 4173; chưa xác minh layout hoặc các event trên trình duyệt. Lần kiểm tra Site riêng tư trước dừng ở cổng đăng nhập, nên không công bố browser QA đã đạt.

## Chốt màu A

Đã loại markup/nút/iframe/handler/style của B và so sánh; kiểm tra cú pháp và build. Tham số theme/embed trong link cũ không đổi màu, được xóa bằng replaceState và giữ fragment. Không tuyên bố đã kiểm tra tương tác trên browser.

## Artwork raster 04/12/2026

Đã quan sát riêng hai ảnh xử lý nền trong; kiểm tra logo viết đúng, mascot cầm ly và ba tia. Kiểm tra alpha, tham chiếu file, cú pháp và build. Không xác nhận khớp pixel/geometry master, không có file vector gốc. Browser QA vẫn chưa được xác nhận do hạ tầng preview trước đó lỗi relay.

## Backend 04/12/2026

20 kiểm thử backend/HTTP đạt: quyền admin/user, giá server, optimistic concurrency, chặn giá lỗi giữa read/insert, chống trùng đồng thời, trạng thái/audit, rate limit, origin/body validation, giữ dữ liệu sau restart, bỏ header identity giả ở dev server.

Backend đã triển khai trên Site riêng tư cùng project. Xác minh trực tiếp hosted API bằng credential bảo trì phía server và cổng truy cập Sites, không dùng danh tính người mua giả:

- Worker + database/migrations trả health thành công.
- Admin bootstrap nạp ba món minh họa, menu trả đúng chế độ thử.
- Request quản trị không có danh tính/quyền bảo trì bị từ chối HTTP 401.
- Tạo một đơn thử: server bỏ qua giá giả gửi từ client và lấy đúng giá menu.
- Gửi lại cùng idempotency key trả đúng đơn cũ; không tạo thêm đơn.
- Đọc lại được đơn từ database; chuyển confirmed rồi cancelled thành công.
- Lịch sử có đúng ba event tạo/xác nhận/hủy. Đơn kiểm thử ARO-D2E8AF39A6 đã hủy, không giao hay thu tiền.
- Trang chủ và /admin trả HTML HTTP 200.

Giới hạn: đây là kiểm tra API trên hạ tầng thật, chưa xác minh giao diện bằng browser với phiên đăng nhập của chủ quán. Các bước đăng nhập, checkout và quản trị qua giao diện cần được duyệt trước mở bán. Chưa tích hợp thanh toán, SMS/email hoặc giao vận tự động.

## Luồng Messenger 04/12/2026

Đã quan sát trực tiếp website mẫu tới form nhận hàng và nút gửi Messenger, không gửi đơn cho MadBrew. AROFINE thêm lựa chọn số lượng/topping, sửa món trong giỏ, thanh giỏ cố định, form nhận hàng riêng và nội dung để copy/paste. Draft chưa có nghĩa khách đã gửi chat.

27 kiểm thử tự động đạt, gồm bảy tình huống mới: giá topping ở server; topping giả/trùng/đã xóa; giới hạn link Messenger; draft và retry; thiếu cấu hình nhận đơn; chuyển khoản chỉ là lựa chọn chưa thanh toán; thay link trong lúc ghi đơn. JS syntax, build và kiểm tra các ID điều khiển đạt.

Browser QA của AROFINE vẫn chưa đạt: preview báo relay 4173 timeout; bản hosted yêu cầu đăng nhập trong phiên browser kiểm thử. Chưa thử clipboard/popup, viewport mobile hay gửi tin Messenger. Không thay cổng truy cập riêng tư hoặc dùng credential bảo trì để vượt đăng nhập browser.

## Quản trị riêng và CMS 04/12/2026

35 kiểm thử tự động đạt. Tám tình huống mới kiểm tra admin HTML/JS/API và preview; draft không lộ ra public; xuất bản và SSR SEO; chống ghi đè; validate/escape; upload R2 và metadata; chặn HTML/SVG giả ảnh; dọn file mới khi lưu metadata thất bại. HTTP test còn kiểm tra nội dung đã xuất bản và file ảnh vẫn giữ nguyên qua restart, và header identity giả không mở được admin trực tiếp.

Đã kiểm tra 69 trường marketing đều có nơi hiển thị, ID trong HTML không trùng, selector điều khiển admin không thiếu, JS syntax và build. Browser QA với tài khoản chủ quán vẫn chưa được xác minh do cổng đăng nhập/preview đã ghi nhận ở trên. Không tuyên bố đã thao tác form quản trị bằng browser.


## Tinh chỉnh thiết kế 06/12/2026

37 kiểm thử đạt, cùng syntax check và Worker build. Hai kiểm thử cấu trúc mới parse cả nguồn và HTML sau CMS: main/dialog là con trực tiếp của body; SVG/nút giỏ không chứa nội dung trang; đủ 69 binding và anchor chính. Đã tái hiện lỗi trên bản nguồn trước khi sửa. Renderer CMS chuyển từ thay thế regex sang cây parse5 để không nuốt nhầm nội dung qua thẻ lồng nhau hoặc thẻ đóng có xuống dòng.

Typography, khoảng trống, khung ảnh, focus/touch target, trạng thái disabled và layout admin được tinh chỉnh bằng lớp refinements.css, giữ nhận diện A. Ba skill đã ghim nguồn/commit, dùng audit tĩnh; xem DESIGN-REVIEW.md và JSON findings. Static audit còn cảnh báo, không phải all-pass.

Preview nội bộ lần này vẫn lỗi relay cổng 4173. Chưa xác minh tương tác clipboard/popup, checkout/admin qua browser hoặc viewport mobile. Không dùng browser/headless khác để vượt hạn chế này. Kiểm tra HTTP và cấu trúc tài liệu không tương đương kiểm tra layout hay thao tác người dùng.


## Bản campaign 07/12/2026

37 test đạt; kiểm tra inventory xác nhận không mất ID, tên trường, href, khóa CMS và anchor. CSS được parse bằng esbuild, không có cảnh báo cú pháp. Token tương phản đạt 4.5:1 cho màu chữ chính/phụ đã kiểm tra. Build thành công.

Không thay DB, menu/giá, nội dung đã xuất bản hoặc auth/admin. Audit nguồn lưu riêng theo ngày, không gọi là browser QA. Preview vẫn báo relay 4173 timeout, status stopped; không dùng server/headless khác để vượt hạn chế.

## Menu Thái Yên 07/12/2026

Bổ sung bốn tình huống: import admin-only/demo-only/đúng nguồn; nạp 34 món và retry giữ sửa của chủ quán; rollback toàn bộ khi lỗi transaction; món một size tính đúng tiền và từ chối size không bán. Nguồn/size/giá đối chiếu trực tiếp ảnh menu chính thức áp dụng 20/11/2026, ghi lại CSV/JSON. Browser QA vẫn chưa được xác minh; thay đổi lần này không dùng preview đang lỗi relay.

41 kiểm thử đạt, syntax check/CSS parse/Worker build thành công. Migration 0003 chỉ thêm available_sizes_json, mặc định M+L cho dữ liệu cũ; import chạy riêng qua endpoint admin, không nằm trong migration.


## Ảnh món Thái Yên 07/12/2026

Đã đối chiếu contact sheet 33 ảnh tải nguyên byte với tên món, gồm ảnh nóng/lạnh riêng của Bạc Sỉu. 32 ảnh 600×600, một ảnh 2048×2048; tất cả PNG hợp lệ, dưới 5 MB/file. Hash SHA-256 và nguồn sản phẩm được lưu trong data/thaiyen-image-sources.json. Cafe Kem Trứng chưa tìm được ảnh riêng, còn placeholder. Không khẳng định đã đủ 34 ảnh.

41 test đạt cùng syntax/build. CSS giữ ảnh trong khung vuông bằng object-fit:contain. Không có browser QA mới do giới hạn preview đã ghi nhận. Script upload xác minh SHA-256 sau khi đọc lại ảnh từ R2 và giữ giá/size/tùy chọn/thiết lập/CMS.


## Font SF Pro Display 07/12/2026

Theo yêu cầu chủ quán, thay font web bằng đúng SF Pro Display từ CSS hiện hành của THAIYEN, weight 300/400/500/600/700. Đã xác nhận metadata năm file WOFF2 và kiểm tra charset bằng fc-scan: toàn bộ chữ trong defaultContent và 34 tên món đều có glyph. SHA-256/URL nguồn ở data/thaiyen-font-sources.json. CSS nguồn còn tải Barlow qua Google Fonts nhưng các rule body/headings/controls đang chỉ định SF Pro Display; không chọn font từ tên file tải sẵn hoặc theo cảm giác.

41 test, syntax check, CSS parse và build đạt. Runtime chỉ đóng gói năm WOFF2 hiện hành và các ảnh webp, không tải font Noto Sans/Bricolage cũ. Chữ tiêu đề giảm về 600, tên món 400 và bỏ thiết lập trục width của font cũ. Không thay dữ liệu D1 hoặc R2. Chưa xác minh line-wrap/viewport bằng browser vì preview trước đó lỗi relay, không gọi là pixel-identical với Thái Yên.

## Ảnh hero mới 07/12/2026

Ảnh concept AI mới 1536×1024 (3:2), ba ly thủy tinh trên một mặt nền kem phẳng, ánh sáng và bóng đổ theo art direction ảnh món THAIYEN. Đã quan sát output imagegen. PNG nguồn giữ nguyên; WebP 137.564 byte dùng trên web. Không thay khung cột/CSS hoặc ảnh menu.

41 test, syntax check và build đạt. Script cập nhật riêng hero_image/hero_image_alt, giữ các trường đã xuất bản khác và phục hồi nội dung nháp chưa xuất bản nếu có. Kiểm tra byte/hash asset từ bản chạy và src/alt/kích thước trong HTML sau CMS; không xem đây là browser layout QA.


## Hero ảnh thật Pexels 07/12/2026

Đã xem contact sheet các lựa chọn, đọc metadata/trang nguồn ba ảnh và giấy phép Pexels, rồi xem WebP ghép hoàn chỉnh. Hero mới 1536×1024, ba ảnh thật ghép cạnh nhau; không gọi imagegen trong lần sửa này. Nguồn chụp 2017/2022 và tác giả/máy ảnh được ghi nhận. Chỉ crop/scale/saturation nhẹ bằng Pillow; không generative fill. Menu, font và layout không đổi. Browser layout chưa được xác minh do hạn chế preview đã ghi nhận.

## Hero cà phê Lâm Đồng 07/12/2026

Đã xem contact sheet và ba ảnh nguồn độ phân giải lớn; chọn Pexels 30658837 của 1500m Coffee, địa điểm Lâm Đồng theo trang nguồn, metadata Sony ILCE-7RM2. Đã quan sát WebP 1536×1024 cuối cùng: một cảnh, quả cà phê rõ, không đổi màu hoặc sinh ảnh. Ảnh này thay bản ghép bị loại; cập nhật riêng ảnh, alt và chú thích địa điểm trong CMS, giữ các trường khác và nháp chưa xuất bản. Giữ palette/font/menu/backend. Chạy syntax check, 41 test và build trước publication; xác minh asset hash và HTML/CMS sau publication. Chưa kiểm tra bố cục bằng browser do preview relay chưa hoạt động.

## Dòng mô tả ColdBrew — 07/12/2026

Cập nhật năm trường CMS: brand_tagline, page_title, meta_description, hero_edition, story_body_2. Giữ menu/giá/ảnh/nháp không liên quan. Dòng dưới logo đổi từ nowrap sang wrap, 14px kể cả mobile, giới hạn chiều rộng theo cột. Chạy check/test/build; xác minh copy đã xuất bản trong CMS và HTML. Chưa xác minh trực quan mobile vì preview relay chưa hoạt động; không gọi kiểm tra CSS là browser QA.

## Trang khách công khai — 07/12/2026

Chủ quán yêu cầu khách xem trang không cần ChatGPT. Đã chuyển audience sang public và xuất bản lại version 17. Sau khi chính sách lan truyền, HTTP không gửi cookie/token trả 200 cho /, /api/menu, /api/content, /api/session; session xác nhận signedIn=false và isAdmin=false. /admin, /admin.js, preview, các API quản trị nội dung/món/thiết lập/đơn/media và lịch sử đơn khách đều trả 401. Browser đang đăng xuất đã mở được storefront và menu. Không thay backend/CMS/menu hay nới quyền quản trị. Chưa chụp bản mobile trong lần này: chụp desktop bị automatic approval từ chối do có thể lộ nội dung ngoài website; không dùng đường vòng.

## Chỉnh giao diện mobile — 07/12/2026

Bổ sung src/mobile.css và đóng gói stylesheet vào Worker; viewport-fit=cover cho safe area. Bản mobile dùng header tự cao, hero gọn, danh sách món ảnh nhỏ/tên/giá dễ quét, filter cuộn ngang, điều khiển chạm 44px, sheet rộng toàn màn hình và giỏ hàng tránh home indicator. Không sửa API, dữ liệu CMS hoặc ảnh món. Check/test/build và parse CSS bắt buộc; kiểm tra stylesheet được phục vụ sau deploy. Browser công khai xem được, nhưng công cụ browser hiện không có API đặt viewport; điều khiển emulation không xác nhận được qua UI. Không tuyên bố kiểm tra layout 320/360/390/430 hay thiết bị thật đã đạt.

## Bỏ nền ảnh món — 08/12/2026

Đọc metadata 33 ảnh gốc: 32 RGBA có alpha 0–255, riêng Trà Mơ RGB nền trắng. Đã xem Sapa Chanh Vàng và Trà Mơ. Bỏ nền CSS của slot ảnh; Trà Mơ dùng multiply theo đúng URL ảnh hiện hành, không ảnh hưởng ảnh upload khác. Không sửa pixel ảnh/R2/CMS/menu. Chạy syntax check, suite và build sau chỉnh; xác minh CSS phục vụ đúng, dữ liệu trước-sau giữ nguyên và quyền admin vẫn khóa. Việc kiểm tra viewport desktop không thay thế mobile QA.
