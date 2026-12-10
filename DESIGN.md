# Hệ thống thiết kế AROFINE — màu A

## Nguyên tắc bắt buộc: ưu tiên điện thoại

Chủ quán xác nhận ngày 07/12/2026: phần lớn khách sử dụng điện thoại. Thiết kế và duyệt bản điện thoại trước, rồi mới mở rộng lên màn hình lớn. Áp dụng xuyên suốt storefront, menu, chi tiết món, giỏ hàng, checkout và thao tác admin trên điện thoại.

- Kiểm tra các chiều rộng 320, 360, 390 và 430 CSS px trước tablet/desktop; không tràn ngang, mất chữ/giá hoặc cắt nút. Tên món dài và nội dung CMS phải xuống dòng được.
- Nội dung đọc chính và chữ nhập liệu tối thiểu 16px; giá và tùy chọn rõ, không cần phóng to. Vùng chạm chính ít nhất 44×44 CSS px và đủ khoảng cách; mọi thao tác dùng được bằng chạm, không phụ thuộc hover.
- Chọn món → tùy chọn → giỏ hàng → checkout → mở Messenger phải thực hiện trọn vẹn trên điện thoại. Nút quan trọng dễ tìm; thông báo lỗi nằm gần trường cần sửa và giữ dữ liệu đã nhập.
- Drawer/dialog cuộn được trên màn hình thấp; kiểm tra bàn phím ảo, xoay màn hình và safe area. Thành phần cố định không che nội dung, nút xác nhận hoặc thông báo.
- Ảnh giữ chủ thể khi crop ở màn hình nhỏ, dung lượng phù hợp; khai báo kích thước để tránh nhảy bố cục. Chỉ ưu tiên tải ảnh hero; ảnh dưới màn hình tải chậm khi phù hợp. Hiệu ứng nhẹ, tôn trọng reduced motion.
- Khi công cụ cho phép, kiểm tra trực quan và thao tác toàn bộ luồng trên viewport điện thoại, thêm thiết bị thật nếu có. Nếu bị chặn, ghi rõ phần chưa xác minh; kiểm tra mã nguồn hoặc test backend không thay thế kiểm tra mobile thực tế.

## Chuẩn được giữ

Dùng xanh #153B74, giấy kem #F1F0EA và mực #1C1715 từ giao diện đã duyệt. Các xanh phụ chỉ là sắc độ pha từ cùng hệ này; không có theme B. Giữ logo chữ và mascot gốc đang dùng. Theo yêu cầu bổ sung ngày 07/12/2026, font chữ đổi sang SF Pro Display giống CSS hiện hành của THAIYEN cho tiêu đề, menu, nội dung, form và admin. Dùng các weight 300/400/500/600/700, tự host WOFF2 đúng nguồn. Logo AROFINE vẫn là artwork đã gửi.

## Thiết kế hiện hành ngày 07/12/2026

- Khung ảnh thẳng, cạnh và cột thống nhất; khoảng trống phân nhóm nội dung, không thêm hộp trang trí.
- Hero nền xanh A, tiêu đề kem đặc, ảnh quả cà phê Lâm Đồng nguyên khung 3:2 ở cột rộng. CTA kem trên xanh. Chữ phụ nằm sau tiêu đề hoặc ở hàng thông tin cuối, không đứng trước tiêu đề.
- Xanh chính ở hero, hành động và closing; xanh pha nhẹ ở dải thương hiệu/lựa chọn; xanh đậm ở lifestyle. Chữ trên xanh dùng kem để rõ và thống nhất. Không gradient nền hoặc màu neon mới.
- Chữ đọc chính 16px, nhãn thao tác 14–15px, metadata phụ 12–13px. Chữ số giá và số lượng dùng tabular numerals. Nội dung dài có thể xuống dòng thay vì ép nowrap.
- Nút, liên kết, trường nhập và số lượng có focus rõ; các nút chạm chính tối thiểu 44px. SVG hình học dùng cho cộng/trừ/đóng, không vẽ lại logo/mascot.
- Chuyển động gồm entrance nhẹ của hero, ảnh zoom 1.02 trong khung, card nhấc 2px trên thiết bị có hover và nút hover/press; không giấu nội dung bằng scroll reveal. Reduced motion tắt chuyển động.
- Admin giữ cấu trúc nhiệm vụ; chỉnh menu, lưu nháp, xem trước, xuất bản và upload ảnh hoạt động theo cùng hệ nút/form. Không dùng hiệu ứng thương mại lên màn hình vận hành.

## Cách áp dụng skill

Project-local skills ở .agents/skills, commit nguồn và license trong design-skills.lock.json. Dùng taste-skill và impeccable cho nhận xét/tinh chỉnh; hallmark là kiểm tra bổ sung. Hệ nhận diện, copy trong CMS, chức năng đặt món và giới hạn nền tảng ưu tiên hơn recipe mẫu của skill. Không tự đổi palette, scaffold lại dự án, bịa thông tin quán hoặc chạy headless browser ngoài đường kiểm thử được nền tảng cho phép.

Nguồn đã cài không bị chỉnh sửa. Không bật hook trên máy và không cài runtime skill vào website. Impeccable telemetry tắt trong cấu hình project. Browser QA dùng Sites preview + công cụ browser được cấp; không dùng script screenshot của skill để vượt lỗi relay hoặc đăng nhập.

## Bố cục và slot ảnh

Hero: chữ/CTA ở cột hẹp, ảnh ở cột rộng, hàng imprint riêng và hàng thông tin cuối; dưới 860px xếp dọc. Ảnh hero dùng tỉ lệ 3:2, khung không có sticker đè lên sản phẩm. Menu: filter nền đặc cho trạng thái chọn, tên/giá phân cấp rõ, ảnh và tiêu đề đều mở tùy chọn. Mobile hẹp một cột để đọc tên/giá, tablet nhỏ hai cột. Lifestyle: ảnh bàn gạch xanh cạnh khối xanh đậm; dưới 860px ảnh 3:2 và nội dung xếp dọc. Story: mascot trái, tiêu đề và nội dung phải; mobile tiêu đề, mascot rồi phần đọc. Closing đặt chữ và wordmark theo cùng hàng trên desktop.

Phần marketing chỉnh trong src/index.html và src/refinements.css. Giữ nguyên chức năng app.js, schema CMS, backend và giao diện vận hành admin. Ảnh menu tham khảo THAIYEN được bổ sung theo yêu cầu chủ quán; không thêm claim mới. Sau khi chủ quán thay ảnh, cần duyệt lại crop và độ tương phản; slot marketing vẫn là concept.


## Hero ảnh ba ly mới 07/12/2026

Ảnh concept AI mới giữ bố cục tam giác: cà phê trước trái, matcha giữa phía sau, trà chanh trước phải. Ly thủy tinh không nắp, một mặt nền kem phẳng, nắng từ trái và bóng đổ về phải; học cách trình bày sản phẩm rõ và tiết chế của ảnh THAIYEN đã đối chiếu. Không dùng bệ/khối trang trí hoặc chữ/logo trong ảnh. Giữ khung 3:2 và bố cục trang hiện hành. Đây là hình mới được tạo bằng AI, không phải ảnh chụp sản phẩm AROFINE.

File runtime assets/arofine-hero-glassware.webp, source artwork/arofine-hero-glassware-source.png. Ảnh cũ giữ cho lịch sử và fallback sản phẩm. CMS hero_image và hero_image_alt được cập nhật riêng theo yêu cầu, không thay copy hay menu khác.


## Lịch sử: bản ghép Pexels đã bị loại, 07/12/2026

Theo yêu cầu mới nhất, thay ảnh hero AI bằng ba ảnh chụp thật Pexels ghép liền kề trong một khung 1536×1024. Cà phê và matcha: Daniel Torobekov, cùng buổi chụp 01/08/2022 trên Sony ILCE-7RM2; trà đá: iconest, chụp 12/11/2017. Giữ nguyên hình dáng/chi tiết trong ảnh nguồn, chỉ crop, scale và giảm saturation nhẹ 0.97; không dùng imagegen, inpainting hoặc generative fill. Nền/bối cảnh từng ảnh vẫn nhìn thấy, không diễn đạt bản ghép là một lần chụp chung tại quán.

Asset hiện hành: assets/arofine-hero-pexels.webp; nguồn và giấy phép: data/pexels-hero-sources.json và docs/PEXELS-HERO.md. Phần ảnh AI ở mục trước là lịch sử, đã ngừng dùng cho hero. Khung trang 3:2, màu A, font SF Pro Display, menu và backend giữ nguyên.

## Hero hiện hành: cà phê Lâm Đồng, 07/12/2026

Theo chỉ đạo mới nhất, dùng một ảnh chụp thật chùm quả cà phê trên cây tại Lâm Đồng: 1500m Coffee / Pexels 30658837, metadata Sony ILCE-7RM2. Quả đỏ làm điểm nhìn, nền lá xanh sâu và khoảng sáng hậu cảnh giữ chiều sâu tự nhiên. Giữ màu ảnh nguồn, chỉ crop rất nhẹ về 3:2 và resize 1536×1024. Không ghép ô, không AI, không thêm chữ/logo vào ảnh. Caption vị trí “LÂM ĐỒNG, VIỆT NAM.” không nhận là vườn của thương hiệu. File assets/arofine-hero-lam-dong.webp; nguồn data/hero-artwork.json. Hai phương án hero trước chỉ còn lưu lịch sử.

## Dòng mô tả thương hiệu — 07/12/2026

Dùng đúng “ColdBrew Cà Phê và Trà Đặc sản”. Giới thiệu thế mạnh ủ lạnh cho cà phê và trà, không tự gán phương pháp này cho mọi món trong menu tham khảo. Dòng dưới logo dùng 14px, xuống dòng tự nhiên, không nowrap/thu chữ trên điện thoại. Không vẽ lại logo để thay chữ.

## Giao diện điện thoại hiện hành — 07/12/2026

File src/mobile.css tải sau refinements.css, chỉ áp dụng storefront dưới 761px. Header không ghim toàn khối, tự tăng chiều cao theo tagline; điều hướng một hàng có thể vuốt. Hero chữ/CTA rồi ảnh 3:2, bỏ metadata trang trí lặp trên mobile. Menu một cột dạng hàng ảnh 104px bên trái (144px từ 480px), tên/giá/mô tả bên phải, bộ lọc ghim khi cuộn menu. Chữ tên 21px, giá/mô tả 16px, điều khiển ít nhất 44px. Giỏ hàng nổi phía dưới có safe area; dialog chọn món/checkout toàn chiều ngang dạng sheet ở đáy, input 16px. Khi xoay ngang màn hình thấp, footer dialog cuộn cùng nội dung. Desktop giữ bố cục cũ. Không đổi dữ liệu CMS/menu hay danh tính/quyền truy cập.

## Ảnh món chỉ giữ ly và bóng — 08/12/2026

Bỏ background/box-shadow của slot ảnh menu, chi tiết món, giỏ hàng và placeholder trên mobile/desktop. 32 PNG nguồn có alpha trong suốt kèm bóng thật, giữ nguyên pixel/alpha. Riêng ảnh Trà Mơ nền trắng: CSS multiply chỉ áp dụng đúng URL ảnh tham khảo hiện tại để hòa trắng vào giấy kem và giữ bóng gốc; không áp dụng cho ảnh mới chủ quán upload. Không tạo lại ảnh hoặc thêm bóng giả. Focus outline và nút chọn món giữ nguyên.

## Tinh chỉnh UI/UX — 09/12/2026

Frame hero phải là containing block của ảnh absolute để ảnh chỉ nằm trong khung 3:2, không phủ tiêu đề/CTA/notice. Giá danh sách dùng size đang bán: thêm “Từ” nếu có nhiều mức giá. Bước xem lại dùng tiêu đề “Kiểm tra nội dung đơn”; khi đổi bước xem lại/sửa thông tin, cuộn dialog về đầu và đưa focus vào heading, giữ thông tin đã nhập. Nút đóng checkout dùng cùng SVG với các dialog khác.

## Tối ưu tìm món và vùng nhìn điện thoại — 09/12/2026

Menu có ô tìm theo tên/mô tả/nhóm, chấp nhận tiếng Việt có hoặc không dấu, kết hợp bộ lọc nhóm và giữ thứ tự từ CMS. Hiện số kết quả, có nút xóa rõ ràng và trạng thái không tìm thấy. Mobile ghim chung ô tìm và nhóm để dùng lại khi cuộn; màn hình thấp cho chúng cuộn bình thường. Input16px, nút xóa44px; nút Search trên bàn phím đóng bàn phím mà không gửi form.

Sheet chọn món/giỏ/checkout dùng visualViewport khi có để co chiều cao và nhấc khỏi vùng bàn phím phủ; fallback100dvh. Áp dụng dưới761px, và riêng sheet trên thiết bị chạm rộng tới1024px để giữ hỗ trợ khi xoay ngang. Bỏ footer sticky khi vùng nhìn thấp hơn500px để nội dung vẫn cuộn được. Không chặn pinch zoom, không thay meta viewport để tắt zoom. Tắt các hiệu ứng hover dịch/zoom trên thiết bị không có hover. Đây là cơ chế hỗ trợ mobile, không thay thế QA Safari trên iPhone thật.

## Ảnh món không có nút đè — 09/12/2026

Bỏ dấu cộng nổi trên ảnh món ở mọi kích thước, kể cả placeholder. Ảnh vẫn bấm được để mở lựa chọn; thao tác có nhãn “Tùy chọn” nằm trong phần tên/giá, tách khỏi ảnh. Giữ nguyên dấu cộng số lượng trong dialog và giỏ. Không thay pixel, crop hoặc bóng ảnh nguồn.

## Rà điện thoại và popup — 10/12/2026

Mobile tiếp tục là chuẩn duyệt mặc định cho mọi thay đổi. Rà cả màn hình dọc 320/360/390/430px và điện thoại xoay ngang rộng hơn breakpoint 760px; vùng chạm không được thu nhỏ khi xoay. Các nút chữ ngắn vẫn có vùng chạm tối thiểu 44×44px. Thanh đóng của từng dialog ghim trong vùng cuộn để khách luôn thoát được khi đọc nội dung dài hoặc bàn phím làm giảm vùng nhìn. Giữ input ít nhất 16px và khả năng zoom của trình duyệt.

Bằng chứng lần rà này phân biệt viewport Chromium/WebKit, mô phỏng vùng bàn phím và smartphone vật lý; không gọi kiểm tra giả lập là nghiệm thu iPhone/Android thật. Xem docs/audits/2026-12-10-mobile-browser-review.md.
