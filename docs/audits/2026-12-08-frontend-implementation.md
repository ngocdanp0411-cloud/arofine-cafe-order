# AROFINE — frontend audit và triển khai, 08/12/2026

## Phạm vi

Rà header, hero, menu, ảnh sản phẩm, lựa chọn món, giỏ và checkout; sửa tập trung vào thao tác đặt món và khả năng dùng trên điện thoại. Giữ thiết kế A, font SF Pro Display, tài sản thương hiệu, ảnh Lâm Đồng, ảnh sản phẩm và bóng gốc, nội dung CMS/menu, chế độ thử nghiệm và quy trình Messenger thủ công.

Đã đọc AGENTS.md, PRODUCT.md, DESIGN.md, quy trình engineering, các skill engineering/frontend/web-design-guidelines phù hợp và craft-floor. Quyết định thương hiệu đã duyệt được ưu tiên; không chuyển ứng dụng HTML/CSS/JS hiện tại sang stack React/MUI trong skill tham khảo. Web Interface Guidelines được lấy từ nguồn upstream ngày kiểm tra.

## Phát hiện và thay đổi

| Mức | Vị trí sau sửa | Bằng chứng | Thay đổi |
| --- | --- | --- | --- |
| P2 | `src/app.js:252`, `:293`, `:302`, `:539` | **Đã tái hiện trên website công khai trước sửa**: mở Cafe Đen M, thêm một ly, mở giỏ, dùng Enter trên “Tăng Cafe Đen”. Số lượng chuyển 1 → 2, tổng 50.000 → 100.000 ₫, nhưng AX focus chuyển về WebArea; đọc DOM chỉ thấy `activeElement.tagName = BODY`. `renderBag()` thay toàn bộ nội dung giỏ, xóa control đang giữ focus. | Sau tăng/giảm, đưa focus về control tương ứng trong dòng hiện tại. Khi xóa dòng, chọn dòng kế tiếp hoặc dòng cuối còn lại. Khi nút tăng chạm giới hạn, chọn nút giảm còn hoạt động. Khi hết món hoặc xóa cả giỏ, focus về “Chọn thêm món”. Dùng `preventScroll` để tránh nhảy vị trí. |
| P3 | `src/app.js:450` | **Phát hiện từ source**, không kích hoạt lỗi clipboard trên trình duyệt: hướng dẫn trước đó chỉ có Ctrl+C/⌘C. | Thêm chạm giữ → chọn tất cả → Sao chép trên điện thoại; vẫn giữ phím tắt máy tính và nhắc dán/bấm Gửi trong Messenger. |
| P3 | `src/mobile.css:156–166` | **Rủi ro suy ra từ CSS, chưa xác minh hình render ở 320px**: footer dùng grid với stepper cố định khoảng 122px, gap12px; trong sheet320px có nội dung khoảng280px, nút còn146px trước padding. Nhãn và giá đặt trong flex một dòng có thể chật, đặc biệt tổng nhiều ly. | Cho nhãn và giá trong nút thêm/cập nhật giỏ tự xuống hai dòng khi thiếu chỗ, giữ giá liền mạch, giữ control stepper tối thiểu44px và safe area hiện có. Desktop không bị tác động. |

## Bằng chứng trình duyệt và giới hạn

- Trang công khai mở trực tiếp trong Chrome Cloud, không có màn hình đăng nhập ChatGPT. Tab13, URL `https://arofine-homepage-ab-review.kh-ng-gian-l-8919.chatgpt.site/`.
- Bản đang chạy tại thời điểm tái hiện là bản trước thay đổi. Quan sát desktop1170×757. Không có API resize/emulation điện thoại được cung cấp; không thay đổi browser hay mở server ngoài quy trình để vượt giới hạn.
- Đã xác minh giỏ 1 → 2 và tổng tiền tương ứng trước sửa; chỉ là giỏ tạm trong trình duyệt. Không submit checkout, tạo đơn lưu, gửi Messenger hay thực hiện thanh toán trong lượt frontend này.
- Đã xóa giỏ tạm, đóng dialog và để tab công khai cho lượt kiểm tra sau phát hành. Bộ lọc vẫn “Tất cả”.
- Header/hero/menu/ảnh và các quy tắc responsive đã được rà từ source. Bằng chứng luồng checkout desktop trước đó nằm tại `2026-12-08-agent-website-audit.md`; không tính lại thành kiểm chứng mobile.
- Clipboard recovery cần xác minh trên thiết bị thật khi trình duyệt từ chối clipboard. Bố cục320/360/390/430px, bàn phím điện thoại, safe area và xoay màn hình chưa được kiểm chứng thực tế.

## Kiểm tra sau phát hành — phiên bản20

Root phát hành PUBLIC phiên bản20, source `3fd3c67b5218bb06c44c7c472e9e93ff3d10290a`, deployment `appgdep_6b17f945c8dc8191a63ed5d3f8e62f5d`, environment revision9 không đổi. Root báo `npm run check`, cả41test, `npm run build` và diff check đều đạt.

Agent frontend đã reload tab13 và kiểm tra UI thực tế trên **Chrome desktop1180×757 CSS px**; con số này đọc trực tiếp từ viewport của lượt sau phát hành, không phải kích thước điện thoại.

| Tình huống thao tác UI | Kết quả quan sát |
| --- | --- |
| Cafe Đen M, một ly → Enter trên tăng | Hai ly,100.000 ₫; focus giữ ở “Tăng Cafe Đen”, không còn rơi về BODY. |
| Bấm Return hai lần trên control đang focus, không định vị lại nút | Hai → bốn ly,200.000 ₫; focus vẫn ở nút tăng. |
| Enter trên giảm, rồi Return trên control đang focus | Bốn → hai ly,100.000 ₫; focus vẫn ở nút giảm. |
| Sửa món thành19ly, cập nhật giỏ, Enter tăng |20ly,1.000.000 ₫; tăng bị disabled, focus chuyển sang giảm. Return tiếp theo giảm còn19ly,950.000 ₫, focus ở giảm. |
| Xóa cả giỏ | Giỏ rỗng,0 ₫; nút tiếp tục đặt hàng disabled, focus ở “Chọn thêm món”. |
| Giỏ gồm Cafe Đen50k + Sapa55k + Solar65k | Tổng170.000 ₫. Xóa dòng đầu Cafe Đen: còn120.000 ₫, focus ở “Xóa Sapa”. |
| Xóa dòng cuối Solar | Còn Sapa55.000 ₫, focus ở “Xóa Sapa”. |
| Return xóa dòng duy nhất Sapa | Giỏ rỗng,0 ₫; focus ở “Chọn thêm món”. |
| Thêm lại một Cafe Đen, dùng giảm từ một ly | Dòng được xóa,0 ₫; focus ở “Chọn thêm món”. |

Không phát hiện hồi quy trong các tình huống trên. Không sửa runtime thêm sau phiên bản20. Không mở checkout, submit đơn, dùng clipboard hay mở/gửi Messenger trong lượt hồi quy này. Kết thúc với giỏ rỗng, bộ lọc “Tất cả”, dialog đóng; tab13 đã đánh dấu để người dùng xem.

Root đồng thời kiểm tra HTTP ẩn danh và dữ liệu, báo: trang/menu/content/session/assets trả200; admin/admin.js/adminAPI/preview trả401 kèm no-store; CMS/menu bằng baseline trước phát hành; bốn file runtime công khai có SHA256 trùng source. Bằng chứng của root: `2026-12-08-frontend-deployment-http.json`. Đây là kết quả HTTP/source của root, tách biệt với kiểm tra UI của agent frontend.

## Bàn giao

Chỉ chỉnh `src/app.js`, `src/mobile.css` và báo cáo này. Không đổi CMS, menu, backend, quyền admin/public, schema/API hoặc cấu hình runtime. Agent không chạy kiểm tra/build để tránh trùng với root; root đã chạy kiểm tra chung và phát hành, sau đó agent frontend kiểm tra UI phiên bản20 như bảng trên.

## Kiểm tra tích hợp của root

- `npm run check`, `npm test` (41/41), `npm run build` và `git diff --check` đã đạt ngày 08/12/2026. Worker đóng gói 21 static assets.
- Root đã review diff: runtime chỉ đổi `src/app.js` và `src/mobile.css`; không thêm module hoặc thay API. Kiểm tra browser bản sửa sẽ thực hiện sau phát hành.
