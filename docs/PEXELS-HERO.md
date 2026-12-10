> Lịch sử: bản ghép này đã bị loại. Hero hiện hành xem [LAM-DONG-HERO.md](LAM-DONG-HERO.md).

# Hero ghép ảnh thật Pexels

Yêu cầu mới nhất: thay hero tạo bởi AI bằng ảnh chụp thật Pexels, ghép bằng công cụ chỉnh ảnh thông thường.

## Nguồn

- Cà phê: [Daniel Torobekov, Pexels 13689962](https://www.pexels.com/photo/close-up-photo-of-a-glass-with-brown-liquid-13689962/), metadata ghi chụp 01/08/2022, Sony ILCE-7RM2.
- Matcha: [Daniel Torobekov, Pexels 13689975](https://www.pexels.com/photo/green-milkshake-on-a-wooden-table-13689975/), metadata ghi chụp cùng buổi 01/08/2022, Sony ILCE-7RM2.
- Trà đá: [iconest, Pexels 4731076](https://www.pexels.com/photo/close-up-shot-of-a-glass-of-iced-tea-4731076/), metadata ghi chụp 12/11/2017.

Đối chiếu trang ảnh và [Pexels License](https://www.pexels.com/license/) ngày 07/12/2026. Giấy phép cho phép dùng trên website và chỉnh sửa; không diễn đạt như tác giả/nhân vật trong ảnh chứng thực thương hiệu. Các ảnh minh họa nhóm thức uống, không phải ảnh chụp sản phẩm AROFINE. File nguồn làm việc là bản Pexels trả theo URL resize 1800px; URL gốc, tác giả, ngày chụp, hash lưu trong data/pexels-hero-sources.json.

## Cách ghép

Chạy `python3 scripts/compose-pexels-hero.py`. Chỉ dùng Pillow: crop khung trung tâm, Lanczos resize, saturation 0.97, ghép ba ô cách nhau 8px màu giấy. Không xóa nền, không thêm vật thể, không sinh lại đồ uống, không dùng bất kỳ model tạo ảnh hoặc generative fill nào. Bản ghép JPG làm việc ở artwork/arofine-hero-pexels-collage.jpg; runtime WebP 1536×1024 ở assets/arofine-hero-pexels.webp.

Giữ nguyên grain, đá, vân gỗ, bóng và góc chụp thật trong từng nguồn. Ghép thành bộ ba ảnh rõ ràng để không mô tả sai rằng ba ly được chụp chung trong một cảnh. Ảnh hero AI trước đó chỉ giữ trong lịch sử nguồn; hero mới không dùng pixel nào từ ảnh AI. Không thay ảnh lifestyle/ảnh menu trong yêu cầu này.
