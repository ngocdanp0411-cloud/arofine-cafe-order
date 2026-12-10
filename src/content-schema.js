// Editable marketing content. Technical checkout and permission rules stay server-owned.
const text = (key, label, value, max = 180) => ({
  key,
  label,
  type: "text",
  default: value,
  max,
});
const area = (key, label, value, max = 1200) => ({
  ...text(key, label, value, max),
  type: "textarea",
});
const image = (key, label, value) => ({
  ...text(key, label, value, 1000),
  type: "image",
});
const toggle = (key, label, value = true) => ({
  key,
  label,
  type: "boolean",
  default: value,
});
export const contentGroups = [
  {
    id: "brand",
    title: "Thương hiệu & tìm kiếm",
    fields: [
      text(
        "page_title",
        "Tiêu đề tab / kết quả tìm kiếm",
        "AROFINE — ColdBrew Cà Phê và Trà Đặc sản",
        120,
      ),
      area(
        "meta_description",
        "Mô tả kết quả tìm kiếm",
        "AROFINE — Cà phê và trà đặc sản, lấy phương pháp ủ lạnh (cold brew) làm thế mạnh. Chọn món và đặt hàng qua Messenger.",
        320,
      ),
      image("brand_logo", "Logo chữ", "/assets/arofine-wordmark.webp"),
      text("brand_logo_alt", "Mô tả logo", "AROFINE"),
      text("brand_tagline", "Dòng dưới logo", "ColdBrew Cà Phê và Trà Đặc sản"),
      text("nav_menu", "Tên mục Menu", "Menu", 60),
      text("nav_moments", "Tên mục Khoảnh khắc", "Một chút AROFINE", 60),
      text("nav_story", "Tên mục Giới thiệu", "Về chúng mình", 60),
    ],
  },
  {
    id: "hero",
    title: "Đầu trang",
    fields: [
      text("hero_eyebrow", "Dòng dẫn", "YOUR DAILY DOSE OF GOOD."),
      text("hero_edition", "Dòng danh mục", "ColdBrew Cà Phê và Trà Đặc sản"),
      text("hero_title_1", "Tiêu đề — dòng 1", "ĐẬM VỊ.", 100),
      text("hero_title_2", "Tiêu đề — dòng 2", "ĐÚNG", 100),
      text("hero_title_accent", "Từ nhấn viền", "GU.", 100),
      area(
        "hero_description",
        "Lời giới thiệu",
        "Ngày có thể vội.\nLy bạn thích thì cứ từ từ.",
        500,
      ),
      text("hero_cta", "Nút chọn món", "TÌM LY CỦA BẠN", 80),
      text("hero_note_1", "Ghi chú 1", "GOOD SIPS."),
      text("hero_note_2", "Ghi chú 2", "FINE MOMENTS."),
      image("hero_image", "Ảnh đầu trang", "/assets/arofine-hero-lam-dong.webp"),
      text(
        "hero_image_alt",
        "Mô tả ảnh đầu trang",
        "Quả cà phê chín trên cành giữa vườn xanh tại Lâm Đồng, Việt Nam — ảnh 1500m Coffee / Pexels",
        300,
      ),
      text("hero_sticker_1", "Nhãn trên ảnh — dòng 1", "TAKE"),
      text("hero_sticker_2", "Nhãn trên ảnh — dòng 2", "A BREAK."),
      text("hero_sticker_3", "Nhãn trên ảnh — dòng 3", "MAKE IT AROFINE."),
      text("hero_caption", "Chú thích ảnh", "LÂM ĐỒNG, VIỆT NAM."),
      text("hero_footer", "Dòng cuối khối", "MỘT LY HỢP GU. MỘT NHỊP RIÊNG."),
      text("hero_explore", "Liên kết khám phá", "KHÁM PHÁ AROFINE", 80),
    ],
  },
  {
    id: "menu",
    title: "Menu & dải chữ",
    fields: [
      toggle("ribbon_visible", "Hiện dải chữ chạy"),
      text("ribbon_1", "Dải chữ 1", "GOOD COFFEE."),
      text("ribbon_2", "Dải chữ 2", "GOOD MATCHA."),
      text("ribbon_3", "Dải chữ 3", "GOOD MOOD."),
      text("ribbon_4", "Dải chữ 4", "AROFINE."),
      text("menu_eyebrow", "Dòng dẫn", "THE DAILY LINE-UP"),
      area("menu_title", "Tiêu đề", "Gu nào cũng\ncó một", 240),
      text("menu_title_accent", "Phần nhấn", "ly riêng.", 120),
      area(
        "menu_description",
        "Mô tả bên phải",
        "Đậm vị cà phê. Mịn vị matcha.\nHay một ngụm trà tươi mát.",
        500,
      ),
      text("category_all", "Tên bộ lọc Tất cả", "Tất cả", 60),
      text("category_coffee", "Tên nhóm Cà phê", "Cà phê", 60),
      text("category_matcha", "Tên nhóm Matcha", "Matcha", 60),
      text("category_tea", "Tên nhóm Trà", "Trà trái cây", 60),
      text(
        "menu_caption",
        "Dòng dưới menu",
        "Chọn một ly. Khám phá hương vị của bạn.",
      ),
    ],
  },
  {
    id: "moments",
    title: "Khoảnh khắc AROFINE",
    fields: [
      toggle("moments_visible", "Hiện khối Khoảnh khắc"),
      image("moments_image", "Ảnh bàn xanh", "/assets/cafe-pause.webp"),
      text(
        "moments_image_alt",
        "Mô tả ảnh",
        "Ảnh concept AI: hai người bạn và những ly cà phê trên bàn xanh",
        300,
      ),
      text("moments_caption", "Chú thích ảnh", "A LITTLE TIME FOR YOURSELF."),
      text("moments_eyebrow", "Dòng dẫn", "THE ART OF TAKING A BREAK."),
      area("moments_title", "Tiêu đề", "Đừng để\nngày chỉ toàn", 240),
      text("moments_title_accent", "Phần nhấn", "vội vàng.", 120),
      area(
        "moments_description",
        "Đoạn giới thiệu",
        "Một ly cà phê giữa hai cuộc hẹn.\nMột ngụm matcha để chậm lại.\nMột khoảng nghỉ chỉ dành cho bạn.",
        1000,
      ),
      text("moments_cta", "Nút chọn món", "CHỌN MỘT CHÚT VUI", 80),
      text("moments_signature", "Chữ ký", "sip. pause. repeat."),
    ],
  },
  {
    id: "story",
    title: "Về chúng mình",
    fields: [
      toggle("story_visible", "Hiện khối Giới thiệu"),
      image(
        "story_image",
        "Mascot / ảnh giới thiệu",
        "/assets/arofine-mascot.webp",
      ),
      text(
        "story_image_alt",
        "Mô tả mascot",
        "Mascot AROFINE tóc xoắn cầm ly, cùng dấu ba tia",
        300,
      ),
      text("story_eyebrow", "Dòng dẫn", "HELLO, WE’RE AROFINE."),
      area(
        "story_title",
        "Tiêu đề",
        "Không cần một dịp lớn.\nChỉ cần một ly",
        240,
      ),
      text("story_title_accent", "Phần nhấn", "bạn thích.", 120),
      area(
        "story_body_1",
        "Đoạn giới thiệu 1",
        "Buổi sáng bắt đầu với vị đậm. Giữa chiều đổi sang một chút dịu mịn. Rồi hẹn nhau, ngồi thêm, nói nốt một câu chuyện.",
        1600,
      ),
      area(
        "story_body_2",
        "Đoạn giới thiệu 2",
        "AROFINE lấy phương pháp ủ lạnh (cold brew) làm thế mạnh trong cách làm cà phê và trà đặc sản. Một cách pha chậm, để bạn thưởng thức theo nhịp của mình.",
        1600,
      ),
      text("story_cta", "Liên kết chọn món", "TÌM GU CỦA BẠN", 80),
      text("story_note_1", "Dòng cuối 1", "COFFEE WITH CHARACTER."),
      text("story_note_2", "Dòng cuối 2", "MATCHA WITH A MOMENT."),
      text("story_note_3", "Dòng cuối 3", "TEA WITH A TWIST."),
    ],
  },
  {
    id: "closing",
    title: "Cuối trang",
    fields: [
      toggle("closing_visible", "Hiện khối kết thúc"),
      text("closing_eyebrow", "Dòng dẫn", "THE DAY IS YOURS."),
      text("closing_title", "Tiêu đề phía trên logo", "MAKE IT", 120),
      area(
        "closing_description",
        "Lời mời",
        "Một ly bạn thích.\nMột ngày của bạn.",
        500,
      ),
      text("closing_cta", "Nút menu", "XEM MENU", 80),
      text("footer_signature", "Câu bên cạnh logo", "Good sips. Fine moments."),
      text("footer_copyright", "Dòng bản quyền", "AROFINE", 240),
      text("footer_note", "Dòng cuối", "GOOD SIPS. FINE MOMENTS."),
    ],
  },
];
export const contentFields = contentGroups.flatMap((group) => group.fields);
export const defaultContent = Object.fromEntries(
  contentFields.map((f) => [f.key, f.default]),
);
