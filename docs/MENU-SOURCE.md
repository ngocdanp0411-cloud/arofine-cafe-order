# Menu tham khảo Thái Yên · kiểm tra 07/12/2026

Theo yêu cầu của chủ AROFINE, dùng 34 món uống từ menu ly chính thức THAIYEN, áp dụng 20/11/2026. Nguồn: https://thaiyencafe.com/pages/menu. Ảnh menu gốc được dẫn trong data/thaiyen-menu-2026-11-20.json, kèm SHA-256 để nhận diện phiên bản. Giá trong ảnh nhân 1.000 thành VND. Nguồn collection có thể khác phiên bản/giá "từ", nên ưu tiên bảng menu ly có ngày áp dụng.

Dữ liệu xem/chỉnh: data/thaiyen-menu-2026-11-20.csv và JSON cùng tên. 24 cà phê (gồm signature), 2 matcha, 4 trà/chanh và 4 đồ uống khác. Không kéo hạt, hàng đóng gói hoặc dụng cụ vào website. Theo yêu cầu bổ sung, lấy ảnh món từ trang sản phẩm THAIYEN; nhận diện website vẫn là AROFINE. Mô tả ngắn chỉ diễn đạt loại món/thành phần nêu trên menu; không sao chép đoạn quảng cáo.

Chín món chỉ có một size được giữ đúng: Katina, Cafe Kem Trứng, Dừa Tươi, Sữa Chua, Sữa Tươi/Sữa Hạt chỉ M; Cafe Dừa, Caramel Latte, V60 và Coco Matcha chỉ L. availableSizes quyết định size được chào bán. Cột giá nội bộ của size không bán được điền cùng giá size có bán để tương thích dữ liệu cũ; không hiển thị hoặc cho đặt size đó. CSV để trống size không có, không tự cộng giá L.

Mọi món nhập là isDemo=true. Giữ chế độ thử; giá này là giá tham khảo Thái Yên, chưa phải bảng giá AROFINE được chốt. Chưa nhập nâng cấp hạt hoặc gọi thêm shot/kem vì cần chủ quán chốt cách bán và định lượng. Ảnh menu tham khảo là ảnh THAIYEN được lấy theo yêu cầu chủ quán, không được mô tả là ảnh sản phẩm AROFINE đã chụp. Cafe Kem Trứng còn placeholder vì chưa tìm thấy ảnh tương ứng.

Nạp bằng admin → Menu → Nạp menu tham khảo Thái Yên hoặc POST /api/admin/menu-imports/thaiyen với confirmSource=thaiyen-2026-11-20. Endpoint kiểm tra admin, chỉ hoạt động khi demo_mode=true. Tạo 34 ID ổn định trong một transaction; gọi lại không trùng và không ghi đè món đã sửa. Chỉ ẩn ba món seed cũ khi ID/tên/giá/isDemo khớp, không xóa đơn hoặc sửa Messenger/CMS/thiết lập. Chủ quán chỉnh tên, giá, size, mô tả, ảnh và trạng thái từng món trong admin như bình thường.


## Ảnh và tên món bổ sung 07/12/2026

Đã đối chiếu 33 ảnh theo trang sản phẩm chính thức, lưu byte gốc trong data/reference-images/thaiyen và nguồn/hash trong data/thaiyen-image-sources.json. Ảnh Bạc Sỉu Nóng lấy đúng gallery bản nóng của /products/bac-siu-1; không dùng ảnh đá cho món nóng. Sữa Tươi/Sữa Hạt dùng ảnh Ly sữa hạt đại diện một lựa chọn thuộc món kết hợp. Các tên giữ theo menu ly đã nhập.

Cafe Kem Trứng có tên/giá trong menu ly, không tìm thấy trang/ảnh riêng trong ba trang collection hiện hành; search "trứng" không trả món, /products/cafe-kem-trung và /products/cafe-trung trả 404. Giữ ô chờ ảnh và ghi rõ thiếu một ảnh. Không tạo ảnh hoặc lấy món khác thay vào.

Source catalog chứa CDN URL để project có nguồn ảnh khi nạp trên DB mới; bản chạy dùng ảnh tải lên R2 và URL /media. Chạy scripts/import-thaiyen-images.mjs với credential qua stdin ẩn để nạp ảnh vào DB hiện có. Script ghép theo ID, giữ giá/size/tùy chọn/trạng thái, dùng version guard và lưu tiến độ không có secret trong .local. Cache upload tránh tải trùng khi tiếp tục; mọi byte ảnh tải lên được so SHA-256 với bản gốc. Không nhúng ảnh tham khảo vào Worker bundle.
