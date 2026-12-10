export class ApiError extends Error {
  constructor(status, message, code = "request_error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export function requireValue(condition, message, status = 422) {
  if (!condition) throw new ApiError(status, message);
}
export function cleanText(value, max, required = true) {
  requireValue(typeof value === "string", "Dữ liệu văn bản không hợp lệ.");
  const text = value.trim();
  requireValue(
    (!required || text.length > 0) && text.length <= max,
    "Thông tin bị thiếu hoặc quá dài.",
  );
  requireValue(
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text),
    "Thông tin có ký tự không hợp lệ.",
  );
  return text;
}
export function integer(value, min, max) {
  requireValue(
    Number.isInteger(value) && value >= min && value <= max,
    "Số lượng hoặc số tiền không hợp lệ.",
  );
  return value;
}
export const transitions = {
  draft: ["confirmed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
export const defaults = {
  demo_mode: true,
  accepting_orders: true,
  pickup_enabled: true,
  delivery_enabled: false,
  delivery_fee_vnd: 0,
  pickup_address: "",
  shop_phone: "",
  shop_hours: "",
  messenger_url: "",
  bank_name: "",
  bank_account: "",
  bank_holder: "",
};
export function messengerUrl(value) {
  const text = cleanText(value ?? "", 300, false);
  if (!text) return "";
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new ApiError(422, "Link Messenger không hợp lệ.");
  }
  requireValue(
    url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash &&
      ((url.hostname === "m.me" && /^\/[a-zA-Z0-9.]+\/?$/.test(url.pathname)) ||
        (["www.facebook.com", "facebook.com"].includes(url.hostname) &&
          /^\/messages\/t\/[a-zA-Z0-9.]+\/?$/.test(url.pathname))),
    "Dùng link https://m.me/tenpage hoặc https://www.facebook.com/messages/t/id của quán.",
  );
  return url.href;
}
export function validateExtras(value = []) {
  requireValue(
    Array.isArray(value) && value.length <= 12,
    "Tối đa 12 tùy chọn cho mỗi món.",
  );
  const seen = new Set();
  return value.map((extra) => {
    requireValue(extra && typeof extra === "object", "Tùy chọn không hợp lệ.");
    const id = cleanText(extra.id, 64);
    requireValue(
      /^[a-z0-9-]+$/.test(id) && !seen.has(id),
      "Mã tùy chọn trùng hoặc không hợp lệ.",
    );
    seen.add(id);
    requireValue(
      ["strength", "topping"].includes(extra.group),
      "Nhóm tùy chọn không hợp lệ.",
    );
    return {
      id,
      name: cleanText(extra.name, 80),
      group: extra.group,
      price: integer(extra.price, 0, 1000000),
    };
  });
}
export function validateOrder(body) {
  requireValue(
    body && typeof body === "object" && !Array.isArray(body),
    "Đơn hàng không hợp lệ.",
  );
  requireValue(
    Array.isArray(body.items) &&
      body.items.length > 0 &&
      body.items.length <= 25,
    "Giỏ hàng cần có từ 1 đến 25 dòng.",
  );
  const items = body.items.map((i) => {
    requireValue(i && typeof i === "object", "Món không hợp lệ.");
    const productId = cleanText(i.productId, 64);
    requireValue(/^[a-z0-9-]+$/.test(productId), "Mã món không hợp lệ.");
    const size = i.size;
    requireValue(["M", "L"].includes(size), "Size không hợp lệ.");
    const sugar = i.sugar ?? "regular";
    requireValue(
      ["less", "regular", "none", "extra"].includes(sugar),
      "Tùy chọn đường không hợp lệ.",
    );
    const extras = i.extras ?? [];
    requireValue(
      Array.isArray(extras) &&
        extras.length <= 12 &&
        extras.every(
          (id) => typeof id === "string" && /^[a-z0-9-]{1,64}$/.test(id),
        ) &&
        new Set(extras).size === extras.length,
      "Topping không hợp lệ.",
    );
    return {
      productId,
      size,
      sugar,
      extras: [...extras].sort(),
      quantity: integer(i.quantity, 1, 20),
      productVersion: integer(i.productVersion, 1, 2147483647),
    };
  });
  requireValue(
    items.reduce((n, i) => n + i.quantity, 0) <= 100,
    "Tối đa 100 ly cho mỗi đơn.",
  );
  const customerName = cleanText(body.customerName, 80);
  const phone = cleanText(body.phone, 20).replace(/[\s()-]/g, "");
  requireValue(
    /^(?:0[35789]\d{8}|\+84[35789]\d{8})$/.test(phone),
    "Nhập số điện thoại Việt Nam hợp lệ.",
  );
  requireValue(
    ["pickup", "delivery"].includes(body.fulfillment),
    "Cách nhận hàng không hợp lệ.",
  );
  const address =
    body.fulfillment === "delivery" ? cleanText(body.address ?? "", 300) : "";
  const paymentMethod = body.paymentMethod ?? "cod";
  requireValue(
    ["cod", "bank_transfer"].includes(paymentMethod),
    "Hình thức thanh toán không hợp lệ.",
  );
  const channel = body.channel ?? "web";
  requireValue(
    ["web", "messenger"].includes(channel),
    "Kênh đặt đơn không hợp lệ.",
  );
  return {
    items,
    customerName,
    phone,
    address,
    fulfillment: body.fulfillment,
    paymentMethod,
    channel,
    requestedTime: cleanText(body.requestedTime ?? "", 100, false),
    note: cleanText(body.note ?? "", 500, false),
  };
}
export function validateProduct(body) {
  requireValue(body && typeof body === "object", "Dữ liệu món không hợp lệ.");
  const category = body.category;
  requireValue(
    ["coffee", "matcha", "tea", "other"].includes(category),
    "Nhóm món không hợp lệ.",
  );
  const sizes = body.availableSizes === undefined ? ["M", "L"] : body.availableSizes;
  requireValue(Array.isArray(sizes) && sizes.length > 0 && sizes.length <= 2 &&
    sizes.every((size) => ["M", "L"].includes(size)) && new Set(sizes).size === sizes.length,
    "Chọn ít nhất một size hợp lệ.");
  const availableSizes = ["M", "L"].filter((size) => sizes.includes(size));
  const priceM = integer(availableSizes.includes("M") ? body.priceM : body.priceL, 1000, 10000000);
  const priceL = integer(availableSizes.includes("L") ? body.priceL : body.priceM, 1000, 10000000);
  const crop = body.imageCrop ?? (category === "other" ? "none" : category);
  requireValue(
    ["coffee", "matcha", "tea", "none"].includes(crop),
    "Ảnh mẫu không hợp lệ.",
  );
  const imageUrl = cleanText(body.imageUrl ?? "", 1000, false);
  if (imageUrl && !/^\/media\/[a-f0-9-]{36}$/.test(imageUrl)) {
    let url;
    try {
      url = new URL(imageUrl);
    } catch {
      throw new ApiError(422, "Đường dẫn ảnh không hợp lệ.");
    }
    requireValue(
      url.protocol === "https:" && !url.username && !url.password,
      "Ảnh phải dùng HTTPS.",
    );
  }
  requireValue(
    typeof body.active === "boolean" && typeof body.isDemo === "boolean",
    "Trạng thái món không hợp lệ.",
  );
  return {
    name: cleanText(body.name, 120),
    category,
    description: cleanText(body.description ?? "", 500, false),
    priceM,
    priceL,
    availableSizes,
    active: body.active ? 1 : 0,
    isDemo: body.isDemo ? 1 : 0,
    imageCrop: crop,
    imageUrl,
    extras: validateExtras(body.extras),
    sortOrder: integer(body.sortOrder ?? 0, 0, 10000),
  };
}
export function productView(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    description: p.description,
    priceM: p.price_m,
    priceL: p.price_l,
    availableSizes: JSON.parse(p.available_sizes_json ?? '["M","L"]'),
    active: !!p.active,
    isDemo: !!p.is_demo,
    imageCrop: p.image_crop,
    imageUrl: p.image_url,
    extras: JSON.parse(p.extras_json ?? "[]"),
    sortOrder: p.sort_order,
    version: p.version,
  };
}
export function orderView(o) {
  return {
    id: o.id,
    code: o.code,
    status: o.status,
    customerName: o.customer_name,
    phone: o.phone,
    address: o.address,
    fulfillment: o.fulfillment,
    note: o.note,
    requestedTime: o.requested_time ?? "",
    paymentMethod: o.payment_method ?? "cod",
    channel: o.channel ?? "web",
    items: JSON.parse(o.items_json),
    subtotal: o.subtotal,
    shippingFee: o.shipping_fee,
    total: o.total,
    isDemo: !!o.is_demo,
    version: o.version,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
  };
}
export function priceOrder(order, products, settings) {
  const items = order.items.map((i) => {
    const p = products.find((p) => p.id === i.productId);
    requireValue(
      p && p.active,
      "Một món đã hết hoặc không còn trong menu.",
      409,
    );
    requireValue(
      settings.demo_mode || !p.is_demo,
      "Món minh họa chưa thể bán.",
      409,
    );
    requireValue(
      p.version === i.productVersion,
      "Menu hoặc giá vừa thay đổi. Vui lòng kiểm tra lại giỏ.",
      409,
    );
    requireValue(JSON.parse(p.available_sizes_json ?? '["M","L"]').includes(i.size),
      "Size này không còn được bán. Vui lòng chọn lại món.", 409);
    const available = JSON.parse(p.extras_json ?? "[]");
    const extras = (i.extras ?? []).map((id) => {
      const extra = available.find((e) => e.id === id);
      requireValue(extra, "Topping vừa thay đổi. Vui lòng chọn lại món.", 409);
      return { ...extra };
    });
    const basePrice = i.size === "L" ? p.price_l : p.price_m;
    const price = basePrice + extras.reduce((n, e) => n + e.price, 0);
    return {
      ...i,
      extras,
      name: p.name,
      basePrice,
      unitPrice: price,
      lineTotal: price * i.quantity,
    };
  });
  requireValue(settings.accepting_orders, "Quán đang tạm ngưng nhận đơn.", 409);
  requireValue(
    order.fulfillment === "pickup"
      ? settings.pickup_enabled
      : settings.delivery_enabled,
    "Cách nhận hàng này chưa được bật.",
    409,
  );
  const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
  const shippingFee =
    order.fulfillment === "delivery" ? settings.delivery_fee_vnd : 0;
  return { items, subtotal, shippingFee, total: subtotal + shippingFee };
}
export function orderMessage(order, settings) {
  const money = (n) => new Intl.NumberFormat("vi-VN").format(n) + "đ";
  const sugar = {
    regular: "Đường thường",
    less: "Ít đường",
    none: "Không đường",
    extra: "Thêm đường",
  };
  return [
    `${order.isDemo ? "[ĐƠN THỬ — KHÔNG GIAO] " : ""}AROFINE · ${order.code ?? "Nội dung đặt hàng"}`,
    "",
    ...order.items.map(
      (i, index) =>
        `${index + 1}. ${i.quantity} × ${i.name} · size ${i.size} · ${sugar[i.sugar]}${i.extras?.length ? " · " + i.extras.map((e) => e.name + " (+" + money(e.price) + ")").join(", ") : ""} — ${money(i.lineTotal)}`,
    ),
    "",
    `Tiền món: ${money(order.subtotal)}`,
    order.fulfillment === "delivery"
      ? `Phí giao dự kiến: ${money(order.shippingFee)} (quán xác nhận)`
      : "Nhận tại quán",
    `Tổng dự kiến: ${money(order.total)}`,
    "",
    `Tên: ${order.customerName}`,
    `Điện thoại: ${order.phone}`,
    order.fulfillment === "delivery"
      ? `Địa chỉ: ${order.address}`
      : settings.pickup_address
        ? `Điểm nhận: ${settings.pickup_address}`
        : "Điểm nhận: chờ quán xác nhận",
    `Giờ nhận mong muốn: ${order.requestedTime || "Sớm nhất có thể"}`,
    `Thanh toán dự kiến: ${order.paymentMethod === "bank_transfer" ? "Chuyển khoản (chưa xác nhận thanh toán)" : "Tiền mặt khi nhận hàng"}`,
    order.note ? `Ghi chú: ${order.note}` : "",
    "",
    "Nhờ quán kiểm tra và xác nhận giúp mình. Nội dung này chưa phải xác nhận đơn hoặc thanh toán.",
  ]
    .filter((line) => line !== null)
    .join("\n");
}
export const seedProducts = [
  {
    id: "coffee",
    name: "Cà phê sữa đá",
    category: "coffee",
    description: "Cà phê đậm vị, thêm một chút mềm mại từ sữa.",
    priceM: 45000,
    priceL: 55000,
    active: 1,
    isDemo: 1,
    imageCrop: "coffee",
    imageUrl: "",
    extras: [
      {
        id: "extra-coffee",
        name: "Thêm cà phê",
        group: "strength",
        price: 8000,
      },
      { id: "extra-milk-foam", name: "Kem sữa", group: "topping", price: 9000 },
    ],
    sortOrder: 0,
  },
  {
    id: "matcha",
    name: "Matcha latte",
    category: "matcha",
    description: "Gợi ý matcha cùng sữa cho khoảng nghỉ giữa ngày.",
    priceM: 55000,
    priceL: 65000,
    active: 1,
    isDemo: 1,
    imageCrop: "matcha",
    imageUrl: "",
    extras: [
      { id: "extra-pearls", name: "Trân châu", group: "topping", price: 5000 },
    ],
    sortOrder: 1,
  },
  {
    id: "tea",
    name: "Trà cam",
    category: "tea",
    description: "Vị trà và cam cho một lựa chọn tươi mát.",
    priceM: 49000,
    priceL: 59000,
    active: 1,
    isDemo: 1,
    imageCrop: "tea",
    imageUrl: "",
    extras: [
      { id: "extra-pearls", name: "Trân châu", group: "topping", price: 5000 },
    ],
    sortOrder: 2,
  },
];
