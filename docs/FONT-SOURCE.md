# SF Pro Display · theo website THAIYEN

Đối chiếu 07/12/2026: https://theme.hstatic.net/1000383842/1001179249/14/custom-styles.scss.css?v=2817 khai báo SF Pro Display cho body; h1–h6; button/input/optgroup/select/textarea; .font-primary/.font-secondary. Năm file WOFF2 lấy từ chính @font-face, không đổi byte. URL, weight và SHA-256 trong data/thaiyen-font-sources.json.

Website AROFINE dùng cùng family cho toàn bộ chữ giao diện; font title 600, tên món 400, các nút 600. Giữ khung layout AROFINE, màu A, artwork logo/mascot, nội dung/menu và luồng đặt hàng. Đây là thay font, không phải sao chép toàn bộ kích thước chữ/bố cục Thái Yên. Body vẫn 16px để dễ đọc.

woff2 được tự host, preload Regular và font-display:swap. Font cũ vẫn nằm trong source lịch sử nhưng không đóng gói vào Worker. Kiểm tra glyph đã bao gồm chữ tiếng Việt, số và ký hiệu tiền trong dữ liệu hiện hành. Không thay chữ logo raster theo font giao diện.
