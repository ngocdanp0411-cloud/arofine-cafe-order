# Logo và mascot dùng trên web

Ngày 04/12/2026: dùng hai ảnh người dùng đính kèm lại trong chat.

- Tham chiếu 1: logo AROFINE kèm mascot cầm ly, nền tròn kem.
- Tham chiếu 2: mascot cầm ly trong đĩa xanh, ba tia, không có chữ.

Ảnh đính kèm được đưa vào công cụ chỉnh ảnh để tách wordmark và cô lập mascot/nền ngoài. Bản kết quả là ảnh raster được xử lý, không phải các byte PNG gốc, không phải vector và không có chứng nhận khớp từng pixel với ảnh gốc. Đã quan sát kết quả để kiểm tra chính tả, biểu cảm, tư thế và ba tia; các chi tiết vẫn cần đối chiếu master khi có.

`arofine-wordmark.png` và `arofine-mascot.png`: kết quả công cụ chỉnh ảnh nền trong. Bản WebP được chuyển định dạng lossless để dùng trên web. Nguồn kết quả được giữ tại /workspace/generated_images; không vẽ lại logo bằng font.

Ứng dụng: wordmark ở header/footer, phiên bản hiển thị bằng mask màu kem trong khối kết trang; mascot ở phần giới thiệu. Chỉ bổ sung nhận diện vào phần thiết kế đã chốt, không đổi bảng màu hoặc khối lifestyle bàn xanh. Menu/giá và giỏ tiếp tục là minh họa, chờ menu thật.
