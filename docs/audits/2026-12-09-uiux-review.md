# AROFINE — rà soát UI/UX, 09/12/2026

## Mục tiêu và chuẩn duyệt

Khách dùng điện thoại để tìm món, đọc giá, chọn size, xem giỏ và chuẩn bị nội dung gửi Messenger. Giữ palette A (#153B74 / #F1F0EA / #1C1715), SF Pro Display, logo/mascot gốc, ảnh hero Lâm Đồng và ảnh món kèm bóng gốc. Đây là lượt cải thiện giao diện hiện hành, không thay hệ nhận diện hay menu của chủ quán.

Đã áp dụng checklist ClaudeKit UI/UX Pro Max và hướng dẫn refinement/adapt/craft-floor của Impeccable. Gợi ý tự động về app-store landing, font khác và palette khác không phù hợp brief nên không áp dụng. Launcher Impeccable không chạy được vì cache engine nằm ngoài vùng ghi; dùng PRODUCT.md, DESIGN.md và đọc mã/render trực tiếp, không tuyên bố đã chạy detector.

## Phát hiện và xử lý

| Mức | Bằng chứng trước sửa trên phiên bản 20 | Xử lý |
| --- | --- | --- |
| P1 | Ở desktop 1212×799 và Chrome responsive 390×844: hero image có `position:absolute`, box 1202×799 ở (0,0), trong khi frame mới chưa có containing block. Ảnh phủ tiêu đề, CTA và notice thử nghiệm, người xem chỉ thấy ảnh cà phê ở phần đầu. | Đặt frame `position:relative`, giữ đúng ảnh nguyên khung 3:2, đưa tiêu đề/CTA trở lại đúng bố cục đã duyệt. |
| P2 | Danh sách ghi Cafe Đen 50.000 ₫; dialog có M 50.000 và L 65.000 ₫. Giá danh sách luôn đọc `priceM` kể cả sản phẩm chỉ bán size L. | Hiển thị giá thấp nhất trong các size đang bán. Thêm “Từ” khi giá giữa các size khác nhau; món một giá vẫn ghi giá chính xác. Không sửa giá CMS hoặc cách tính giá server. |
| P2 | Luồng guest thực tế ở 390×844: sau xem lại nội dung đơn, focus rơi vào BODY, dialog giữ scrollTop108 và heading ở y≈4 phía trên vùng nhìn. Tiêu đề “Ly bạn thích, sắp tới rồi.” cũng chưa mô tả đúng bước bản soạn chưa gửi. | Đổi tiêu đề thao tác thành “Kiểm tra nội dung đơn”. Chuyển focus về heading và cuộn dialog lên đầu sau xem lại hoặc quay về sửa thông tin; dữ liệu form được giữ. |
| P3 | Nút đóng checkout dùng ký tự ×, còn các dialog khác dùng SVG nét 1.7. | Dùng cùng SVG đóng với dialog sản phẩm/giỏ, giữ tên truy cập và vùng chạm. |
| P2 | Kiểm tra sau bản 21 ở 320×844 xác nhận input số lượng chỉ 32×24,8px, nhỏ hơn chuẩn vùng chạm 44px đã chốt, dù nút cộng/trừ đủ 44px. | Tăng vùng nhập số lượng tối thiểu 44×44px, giữ nút thêm giỏ cho phép nhãn/giá xuống dòng ở 320px. |
| P2 | Ở 430px, chú thích Lâm Đồng kế thừa `position:absolute` từ layout cũ; parent 0×0 và chú thích nổi trên ribbon sau khi cuộn, ngoài hero. | Trả chú thích về luồng bình thường trong hàng dưới ảnh; giữ chữ kem trong hero xanh. |

## Quan sát và giới hạn trước phát hành

- Mở trang công khai không yêu cầu đăng nhập. Menu/card, tùy chọn, giỏ và form có chữ đọc được ở 390px; không phát hiện tràn ngang toàn trang ở kích thước này. Bộ lọc là strip cuộn có chủ đích.
- Chế độ responsive được bật bằng UI DevTools của Chrome qua Cloud desktop; viewport 390×844 được đọc lại từ DOM. Đây là render Chromium mô phỏng, không phải iPhone/Android thật.
- Pointer API bị timeout trong responsive mode; đã ghi nhận trở ngại và dùng bàn phím cho thao tác luồng. Không coi kích thước render là bằng chứng đã kiểm tra cử chỉ chạm.
- Đã kiểm tra guest qua UI “Đơn của tôi” → “Đăng nhập để xem đơn”; bản xem lại chỉ chuẩn bị nội dung thử với dữ liệu giả. Không bấm sao chép/mở/gửi Messenger, không thanh toán. Giỏ tạm và trường thông tin thử đã dọn trước reload.
- Menu 34 món vẫn là menu tham khảo/thử nghiệm. Ảnh Cafe Kem Trứng chưa có vẫn dùng placeholder trung thực. Ảnh lifestyle concept AI hiện có nằm ngoài phạm vi thay hero và không được nhận là ảnh quán thật.
- Chưa kiểm chứng Safari, Android thật, bàn phím ảo, safe area thật, mạng chậm hoặc quyền sửa của tài khoản admin.

## Kiểm tra mã và phát hành

- `npm run check`, `npm test` (41/41), `npm run build` và `git diff --check` đã đạt.
- Runtime chỉ đổi `src/refinements.css`, `src/app.js`, `src/index.html`. Không đổi API, dữ liệu, schema, thiết lập nhận đơn hoặc quyền truy cập.

## Kết quả sau phát hành

Phiên bản cuối: **23**, source `cf5d968a17e90db03e251e7cb7a150606cc747a9`, deployment `appgdep_6b190a48588081918c6f9faea6baaa94` succeeded. Storefront public, environment revision9 không đổi. Phiên bản21 sửa hero/giá/checkout, 22 bổ sung vùng chạm số lượng; 23 chỉnh riêng vị trí chú thích ảnh. Không có thay đổi runtime sau bản23.

| Kiểm tra render/thao tác | Kết quả |
| --- | --- |
| 320×844 | Hero đúng khung, CTA rộng288px, không tràn ngang trang/card. Tên dài Cold Brew Hibiscus Bưởi Hồng xuống dòng. Input số lượng44×44px; 20ly có nút 134×66,6px, tổng1.300.000 ₫ không tràn nội dung. |
| 360×844 | PageWidth360; 0card tràn ngang, hero nằm trong frame. Giá Sapa “Từ55.000 ₫”; V60 chỉ L “80.000 ₫”, Coco Matcha chỉ L “75.000 ₫”. |
| 390×844 | PageWidth390; hero nằm đúng frame, tiêu đề/CTA hiện rõ, 0card tràn ngang. Bản23 xác minh chú thích static và nằm trong hero. |
| 430×844 | PageWidth430; 0card tràn ngang, hero nằm trong frame. Đây cũng là kích thước phát hiện caption lệch ở bản22. |
| Hồi quy caption bản23 ở320px | Static, nằm trong hero, pageWidth320; không còn nổi trên ribbon. |
| Desktop1212×799 bản23 | Grid397,8px/655,2px; ảnh nằm cột phải, tiêu đề/CTA bên trái, chú thích dưới ảnh và trong hero. Không tràn ngang toàn trang. |
| Luồng guest320px bản22 | Chọn sizeL99.000 ₫ → giỏ → thông tin → xem lại: bản soạn đúng99.000, focus vào `checkout-title`, dialog scrollTop0 và tiêu đề thấy được. “Sửa thông tin” giữ tên đã nhập, focus heading/scrollTop0. Bản23 chỉ sửa CSS caption, không đổi code luồng. |

Các chiều rộng được chỉnh bằng UI DevTools và xác minh bằng DOM, kèm screenshot của trang trong lượt kiểm tra. Luồng chủ yếu thao tác bàn phím; có một lần bấm Menu qua chuột Cloud desktop trong render mô phỏng. Không suy ra rằng đã kiểm tra đầy đủ gesture chạm, Safari hay điện thoại thật. Pointer API bị timeout là giới hạn công cụ, không được kết luận là website chặn thao tác người dùng.

Kiểm tra HTTP/source độc lập lưu tại `2026-12-09-uiux-deployment-http.json`: trang khách/API công khai200, admin/admin.js/adminAPI/preview401 và no-store. Menu/CMS bằng baseline trước sửa, bốn file JS/CSS runtime khớp source. Các error console gần nhất được đọc đến từ extension Cloud browser; không nhận chúng là lỗi app.

Lượt HTTP đầu sau bản23 gặp một phản hồi503 ở `/styles.css`; lượt kiểm tra lại ngay sau đó trả200 và hash khớp. Không đủ bằng chứng quy nguyên nhân cho mã nguồn hoặc kết luận về độ ổn định dài hạn.

Không bấm copy hoặc mở/gửi Messenger. Bản soạn guest không lưu lịch sử; giỏ và trường tên/điện thoại giả đã dọn. Tab15 để lại bản public, không mở dialog. Các giới hạn thiết bị thật/clipboard/admin nêu trên vẫn còn, không chấm điểm tổng UI/UX hoặc tuyên bố WCAG đầy đủ từ lượt kiểm tra hẹp này.
