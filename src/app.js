import { icon } from "/ui-icons.js";
import { filterMenu, dialogViewport } from "/storefront-utils.js";
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    n,
  );
const sugarNames = {
  regular: "Đường thường",
  less: "Ít đường",
  none: "Không đường",
  extra: "Thêm đường",
};
const statusNames = {
  draft: "Bản soạn Messenger · chưa xác nhận",
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  preparing: "Đang pha chế",
  ready: "Sẵn sàng nhận / giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};
const state = {
  category: "all",
  search: "",
  products: [],
  settings: {},
  bag: [],
  submitting: false,
  pending: null,
  handoff: null,
};
try {
  const saved = JSON.parse(localStorage.getItem("arofine-bag-v1") ?? "[]");
  if (Array.isArray(saved))
    state.bag = saved
      .filter(
        (i) =>
          i &&
          typeof i.productId === "string" &&
          ["M", "L"].includes(i.size) &&
          Object.hasOwn(sugarNames, i.sugar) &&
          Number.isInteger(i.quantity) &&
          i.quantity > 0 &&
          i.quantity <= 20 &&
          (!i.extras ||
            (Array.isArray(i.extras) &&
              i.extras.length <= 12 &&
              i.extras.every((x) => typeof x === "string"))),
      )
      .slice(0, 25)
      .map((i) => ({
        productId: i.productId,
        size: i.size,
        sugar: i.sugar,
        quantity: i.quantity,
        extras: [...new Set(i.extras ?? [])].sort(),
      }));
} catch {}
async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      "content-type": "application/json",
      "x-arofine-client": "1",
      ...options.headers,
    },
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Phiên truy cập chưa sẵn sàng. Hãy tải lại trang.");
  const data = await res.json();
  if (!res.ok) {
    const e = Error(data.error ?? "Chưa xử lý được yêu cầu.");
    e.status = res.status;
    throw e;
  }
  return data;
}
function persist() {
  try {
    localStorage.setItem("arofine-bag-v1", JSON.stringify(state.bag));
  } catch {}
}
let timer;
function notify(message) {
  clearTimeout(timer);
  $("#notification").textContent = message;
  $("#notification").classList.add("visible");
  timer = setTimeout(
    () => $("#notification").classList.remove("visible"),
    4500,
  );
}
function drinkImage(p) {
  if (!p.imageUrl && p.imageCrop === "none")
    return '<span class="product-image-placeholder"><img src="/assets/arofine-wordmark.webp" alt="" width="2172" height="724" loading="lazy"><small>Ảnh món đang cập nhật</small></span>';
  return p.imageUrl
    ? `<img class="custom-product-photo" src="${esc(p.imageUrl)}" alt="${esc(p.name)}" width="600" height="600" loading="lazy">`
    : `<span class="product-photo"><img src="assets/drinks-campaign.webp" class="crop-${esc(p.imageCrop)}" alt="" loading="lazy" width="1536" height="1024"></span>`;
}
function product(id) {
  return state.products.find((p) => p.id === id);
}
function unitPrice(line) {
  const p = product(line.productId);
  return p
    ? (line.size === "L" ? p.priceL : p.priceM) +
        (line.extras ?? []).reduce(
          (n, id) => n + (p.extras.find((e) => e.id === id)?.price ?? 0),
          0,
        )
    : 0;
}
const lineKey = (i) =>
  JSON.stringify([i.productId, i.size, i.sugar, [...(i.extras ?? [])].sort()]);
const bagSubtotal = () =>
  state.bag.reduce((n, i) => n + unitPrice(i) * i.quantity, 0);
function menuPrice(p) {
  const prices = (p.availableSizes ?? ["M", "L"]).map((size) =>
    size === "L" ? p.priceL : p.priceM,
  );
  const lowest = Math.min(...prices);
  return `${prices.some((price) => price !== lowest) ? "Từ " : ""}${money(lowest)}`;
}
function renderProducts() {
  const list = filterMenu(state.products, state.category, state.search);
  $("#menu-result-count").textContent = `${list.length} món${state.search.trim() ? " phù hợp" : ""}`;
  $("#menu-search-clear").hidden = !state.search;
  $("#products").innerHTML = list.length
    ? list
        .map(
          (p) =>
            `<article class="product-card"><button class="product-image" data-view="${esc(p.id)}" aria-label="Tùy chọn ${esc(p.name)}">${drinkImage(p)}</button><div class="product-info"><div><span class="product-category">${{ coffee: "COFFEE", matcha: "MATCHA", tea: "FRUIT TEA", other: "ĐỒ UỐNG KHÁC" }[p.category]}</span><h3><button data-view="${esc(p.id)}">${esc(p.name)}</button></h3><p>${esc(p.description)}</p><button data-view="${esc(p.id)}" class="text-link product-customize">Tùy chọn ${icon("plus", 16)}</button></div><span class="price">${menuPrice(p)}</span></div></article>`,
        )
        .join("")
    : state.products.length
      ? '<p class="menu-empty">Không có món phù hợp. Thử từ khóa khác hoặc chọn nhóm “Tất cả”.</p>'
      : '<p class="menu-empty">Menu đang được cập nhật. Vui lòng quay lại sau.</p>';
  $$("[data-view]").forEach((b) =>
    b.addEventListener("click", () => showProduct(b.dataset.view)),
  );
}
async function loadMenu() {
  const data = await api("/api/menu");
  state.products = data.products.map((p) => ({ ...p, extras: p.extras ?? [] }));
  state.settings = data.settings;
  $("#menu-search").disabled = false;
  // Keep stale choices visible; the server will ask for a fresh selection instead of silently changing a topping.
  state.bag = state.bag.filter((i) => product(i.productId));
  persist();
  const notice = $("#store-notice");
  notice.hidden = !data.settings.demo_mode && data.settings.accepting_orders;
  notice.textContent = data.settings.demo_mode
    ? "Chế độ thử nghiệm · Menu minh họa. Đơn thử không được giao hoặc thu tiền."
    : data.settings.accepting_orders
      ? ""
      : "Quán đang tạm ngưng nhận đơn.";
  renderProducts();
  renderBag();
}
function showProduct(id, index = null) {
  const p = product(id);
  if (!p) return;
  const existing = index === null ? null : state.bag[index];
  const initial = existing ? { ...existing, extras: [...existing.extras] } : {
    size: (p.availableSizes ?? ["M", "L"])[0],
    sugar: "regular",
    extras: [],
    quantity: 1,
  };
  if ($("#bag-dialog").open) $("#bag-dialog").close();
  if (!(p.availableSizes ?? ["M", "L"]).includes(initial.size)) {
    initial.size = p.availableSizes[0];
    notify("Size cũ đã ngừng bán. Hãy kiểm tra lựa chọn trước khi cập nhật giỏ.");
  }
  const extrasGroup = (group, title) =>
    p.extras.filter((e) => e.group === group).length
      ? `<fieldset class="choice-group"><legend>${title}<span>Tùy chọn</span></legend>${p.extras
          .filter((e) => e.group === group)
          .map(
            (e) =>
              `<label class="choice-chip extra-choice"><input type="checkbox" name="extras" value="${esc(e.id)}" ${initial.extras.includes(e.id) ? "checked" : ""}><span>${esc(e.name)}</span><b>+${money(e.price)}</b></label>`,
          )
          .join("")}</fieldset>`
      : "";
  $("#product-detail").innerHTML =
    `<div class="detail-image">${drinkImage(p)}</div><div class="product-detail-copy"><p class="eyebrow">MAKE IT YOURS.</p><h2 id="product-title">${esc(p.name)}</h2><p>${esc(p.description)}</p><form id="product-form"><fieldset class="choice-group"><legend>Chọn size<span>Bắt buộc</span></legend><div class="choice-row">${(p.availableSizes ?? ["M", "L"]).map((size) => `<label class="choice-chip"><input type="radio" name="size" value="${size}" ${initial.size === size ? "checked" : ""}> Size ${size}<b>${money(size === "M" ? p.priceM : p.priceL)}</b></label>`).join("")}</div></fieldset><fieldset class="choice-group"><legend>Độ ngọt</legend><div class="choice-row sugar-row">${Object.entries(
      sugarNames,
    )
      .map(
        ([value, name]) =>
          `<label class="choice-chip"><input type="radio" name="sugar" value="${value}" ${initial.sugar === value ? "checked" : ""}>${name}</label>`,
      )
      .join(
        "",
      )}</div></fieldset>${extrasGroup("strength", "Độ đậm")}${extrasGroup("topping", "Topping")}<div class="product-submit-row"><div class="stepper"><button type="button" id="product-minus" aria-label="Giảm số lượng">${icon("minus")}</button><input id="product-quantity" name="quantity" type="number" min="1" max="20" value="${initial.quantity}" required aria-label="Số lượng"><button type="button" id="product-plus" aria-label="Tăng số lượng">${icon("plus")}</button></div><button class="button primary" type="submit"><span>${existing ? "Cập nhật giỏ" : "Thêm vào giỏ"}</span><strong id="product-line-price"></strong></button></div><p id="product-error" class="form-error" role="alert"></p></form>${p.isDemo ? '<small class="dialog-note">Món, topping và giá minh họa; chỉ tạo đơn thử.</small>' : ""}</div>`;
  const form = $("#product-form"),
    quantity = $("#product-quantity");
  const selection = () => {
    const f = new FormData(form);
    return {
      productId: id,
      size: f.get("size"),
      sugar: f.get("sugar"),
      extras: f.getAll("extras").sort(),
      quantity: Number(f.get("quantity")),
    };
  };
  const update = () => {
    const i = selection();
    $("#product-line-price").textContent = money(unitPrice(i) * i.quantity);
    $("#product-minus").disabled = i.quantity <= 1;
    $("#product-plus").disabled = i.quantity >= 20;
  };
  form.addEventListener("input", update);
  $("#product-minus").addEventListener("click", () => {
    quantity.value = Math.max(1, Number(quantity.value) - 1);
    update();
  });
  $("#product-plus").addEventListener("click", () => {
    quantity.value = Math.min(20, Number(quantity.value) + 1);
    update();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const line = selection();
    const next = state.bag.filter((_, i) => i !== index).map((i) => ({ ...i }));
    const match = next.find((i) => lineKey(i) === lineKey(line));
    if (match) match.quantity += line.quantity;
    else next.push(line);
    if (
      next.some((i) => i.quantity > 20) ||
      next.length > 25 ||
      next.reduce((n, i) => n + i.quantity, 0) > 100
    ) {
      $("#product-error").textContent =
        "Tối đa 20 ly mỗi tùy chọn, 25 dòng và 100 ly mỗi đơn.";
      return;
    }
    state.bag = next;
    persist();
    renderBag();
    $("#product-dialog").close();
    if (existing) $("#bag-dialog").showModal();
    notify(
      existing
        ? "Đã cập nhật món trong giỏ."
        : "Đã thêm vào giỏ. Bấm thanh giỏ hàng để xem.",
    );
  });
  $("#product-dialog").showModal();
  update();
}
function focusBagLine(index, selector) {
  const row = $$(".bag-item", $("#bag-items"))[
    Math.min(index, state.bag.length - 1)
  ];
  const target = row && $(selector, row);
  const fallback = row
    ? $(".stepper button:not(:disabled)", row)
    : $("#bag-continue");
  (target && !target.disabled ? target : fallback)?.focus({
    preventScroll: true,
  });
}
function renderBag() {
  const count = state.bag.reduce((n, i) => n + i.quantity, 0),
    subtotal = bagSubtotal();
  $("#bag-count").textContent = count;
  $("#sticky-count").textContent = count;
  $("#sticky-items").textContent = `${count} ly đã chọn`;
  $("#sticky-total").textContent = money(subtotal);
  $("#sticky-bag").hidden = !count;
  document.body.classList.toggle("has-cart", !!count);
  $("#bag-items").innerHTML = count
    ? state.bag
        .map((i, index) => {
          const p = product(i.productId);
          const extras = (i.extras ?? []).map(
            (id) =>
              p?.extras.find((e) => e.id === id)?.name ??
              "Tùy chọn đã thay đổi",
          );
          return `<article class="bag-item"><div class="bag-thumb">${p ? drinkImage(p) : ""}</div><div class="bag-item-copy"><h3>${esc(p?.name ?? "Món đang tải")}</h3><p>Size ${i.size} · ${esc(sugarNames[i.sugar])}</p>${extras.length ? `<p class="bag-extras">${extras.map(esc).join(" · ")}</p>` : ""}<div class="bag-item-links"><button data-edit-line="${index}" class="text-link">Sửa món</button><button data-remove-line="${index}" class="text-link" aria-label="Xóa ${esc(p?.name)}">Xóa</button></div><div class="bag-item-bottom"><div class="stepper"><button data-index="${index}" data-delta="-1" aria-label="Giảm ${esc(p?.name)}">${icon("minus")}</button><b>${i.quantity}</b><button data-index="${index}" data-delta="1" aria-label="Tăng ${esc(p?.name)}" ${i.quantity >= 20 || count >= 100 ? "disabled" : ""}>${icon("plus")}</button></div><strong>${money(unitPrice(i) * i.quantity)}</strong></div></div></article>`;
        })
        .join("")
    : '<p class="empty-note">Giỏ hàng chưa có món. Chọn một ly trong menu để bắt đầu.</p>';
  $$("[data-index]").forEach((b) =>
    b.addEventListener("click", () => {
      const index = Number(b.dataset.index);
      state.bag[index].quantity += Number(b.dataset.delta);
      state.bag = state.bag.filter((i) => i.quantity > 0);
      persist();
      renderBag();
      focusBagLine(index, `[data-delta="${b.dataset.delta}"]`);
    }),
  );
  $$("[data-remove-line]").forEach((b) =>
    b.addEventListener("click", () => {
      const index = Number(b.dataset.removeLine);
      state.bag.splice(index, 1);
      persist();
      renderBag();
      focusBagLine(index, "[data-remove-line]");
    }),
  );
  $$("[data-edit-line]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = Number(b.dataset.editLine);
      showProduct(state.bag[i].productId, i);
    }),
  );
  $("#bag-total").textContent = money(subtotal);
  $("#checkout-open").disabled = !count || !state.settings.accepting_orders;
  $("#clear-bag").hidden = !count;
  const select = $("#fulfillment");
  for (const option of select.options)
    option.disabled =
      option.value === "pickup"
        ? !state.settings.pickup_enabled
        : !state.settings.delivery_enabled;
  if (select.selectedOptions[0]?.disabled) {
    const available = [...select.options].find((o) => !o.disabled);
    if (available) select.value = available.value;
  }
  const bankReady = !!(
    state.settings.bank_name &&
    state.settings.bank_account &&
    state.settings.bank_holder
  );
  $("#bank-choice").hidden = !bankReady;
  if (!bankReady) $('[name="paymentMethod"][value="cod"]').checked = true;
  $("#checkout-explanation").textContent = state.settings.demo_mode
    ? "Đây là luồng đặt đơn thử. Không giao hàng, không thu tiền."
    : "Điền thông tin rồi gửi nội dung đơn cho quán qua Messenger. Quán sẽ xác nhận trước khi chuẩn bị.";
  updateFulfillment();
  updateBank();
}
function updateFulfillment() {
  const delivery = $("#fulfillment").value === "delivery";
  $("#address-label").hidden = !delivery;
  $("#address-label textarea").required = delivery;
  $("#checkout-total").textContent = money(
    bagSubtotal() + (delivery ? (state.settings.delivery_fee_vnd ?? 0) : 0),
  );
  $("#shipping-note").textContent = delivery
    ? "Phí giao dự kiến: " +
      money(state.settings.delivery_fee_vnd ?? 0) +
      " · Quán sẽ xác nhận phí và khu vực giao qua Messenger."
    : state.settings.pickup_address
      ? "Nhận tại: " + state.settings.pickup_address
      : "Điểm nhận sẽ được quán xác nhận qua Messenger.";
}
function updateBank() {
  const bank = $('[name="paymentMethod"]:checked')?.value === "bank_transfer";
  $("#bank-info").hidden = !bank;
  $("#bank-info").textContent = bank
    ? `${state.settings.bank_name} · ${state.settings.bank_account} · ${state.settings.bank_holder}. Chỉ chuyển khoản sau khi quán xác nhận đơn; website không tự xác nhận thanh toán.`
    : "";
}
function openCheckout() {
  if (!state.bag.length) return;
  $("#bag-dialog").close();
  $("#checkout-form").hidden = false;
  $("#handoff-panel").hidden = true;
  $("#checkout-step").textContent = "THÔNG TIN NHẬN HÀNG";
  $("#checkout-title").textContent = "Một chút nữa là xong.";
  $("#checkout-dialog").showModal();
  updateFulfillment();
}
$("#checkout-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.submitting || !state.bag.length) return;
  const f = new FormData(e.currentTarget);
  const payload = {
    customerName: f.get("customerName"),
    phone: f.get("phone"),
    address: f.get("address"),
    fulfillment: f.get("fulfillment"),
    requestedTime: f.get("requestedTime"),
    paymentMethod: f.get("paymentMethod"),
    note: f.get("note"),
    channel: "messenger",
    items: state.bag.map((i) => ({
      ...i,
      productVersion: product(i.productId)?.version,
    })),
  };
  const signature = JSON.stringify(payload);
  if (state.pending?.signature !== signature)
    state.pending = { signature, key: crypto.randomUUID() };
  state.submitting = true;
  $("#submit-order").disabled = true;
  $("#submit-order").textContent = "Đang chuẩn bị nội dung...";
  $("#checkout-error").textContent = "";
  try {
    const quote = await api("/api/checkout/preview", {
      method: "POST",
      body: signature,
    });
    let prepared = quote;
    if (quote.handoffReady) {
      try {
        prepared = await api("/api/orders", {
          method: "POST",
          headers: { "idempotency-key": state.pending.key },
          body: signature,
        });
      } catch (err) {
        if (err.status !== 401) throw err;
      }
    }
    state.handoff = prepared;
    $("#order-message").value = prepared.message;
    $("#checkout-form").hidden = true;
    $("#handoff-panel").hidden = false;
    $("#checkout-step").textContent = "KIỂM TRA & GỬI QUA MESSENGER";
    $("#checkout-title").textContent = "Kiểm tra nội dung đơn";
    const ready = !!prepared.messengerUrl;
    $("#copy-and-chat").disabled = !ready;
    $("#messenger-open").hidden = !ready;
    if (ready) $("#messenger-open").href = prepared.messengerUrl;
    $("#handoff-note").textContent = ready
      ? `${prepared.order?.code ? prepared.order.code + " · " : ""}Đây là bản soạn, chưa gửi đến quán. Hãy dán nội dung vào Messenger và bấm Gửi.${prepared.order ? "" : " Bản soạn này chưa lưu vào lịch sử tài khoản."}`
      : "Quán chưa thêm link Messenger nhận đơn. Bạn có thể xem, sao chép nội dung; nút mở chat sẽ bật khi thông tin quán được cấu hình.";
    $("#copy-status").textContent = "";
    $("#handoff-error").textContent = "";
    focusCheckoutStep();
  } catch (err) {
    $("#checkout-error").textContent = err.message;
    if (err.status === 409) {
      try {
        await loadMenu();
      } catch {}
    }
  } finally {
    state.submitting = false;
    $("#submit-order").disabled = !state.settings.accepting_orders;
    $("#submit-order").textContent = "Xem lại nội dung đơn";
  }
});
async function copyMessage() {
  try {
    await navigator.clipboard.writeText($("#order-message").value);
    $("#copy-status").textContent =
      "Đã sao chép nội dung. Dán vào ô chat Messenger và bấm Gửi để quán nhận đơn.";
    $("#handoff-error").textContent = "";
    return true;
  } catch {
    $("#order-message").focus();
    $("#order-message").select();
    $("#handoff-error").textContent =
      "Trình duyệt chưa cho sao chép tự động. Trên điện thoại, chạm giữ nội dung đơn, chọn tất cả rồi chọn Sao chép. Trên máy tính, nhấn Ctrl+C (hoặc ⌘C). Sau đó bấm Mở Messenger, dán vào ô chat và bấm Gửi.";
    return false;
  }
}
$("#copy-only").addEventListener("click", copyMessage);
$("#copy-and-chat").addEventListener("click", async () => {
  if (!state.handoff?.messengerUrl) return;
  const copied = await copyMessage();
  if (copied) {
    window.open(state.handoff.messengerUrl, "_blank", "noopener,noreferrer");
    $("#copy-status").textContent +=
      " Nếu chưa thấy cửa sổ chat, bấm Mở Messenger bên dưới.";
  }
});
$("#edit-checkout").addEventListener("click", () => {
  $("#handoff-panel").hidden = true;
  $("#checkout-form").hidden = false;
  $("#checkout-title").textContent = "Một chút nữa là xong.";
  $("#checkout-step").textContent = "THÔNG TIN NHẬN HÀNG";
  focusCheckoutStep();
});
function focusCheckoutStep() {
  $("#checkout-dialog").scrollTop = 0;
  $("#checkout-title").focus({ preventScroll: true });
}
function renderOrder(o) {
  $("#orders-content").innerHTML =
    `<p class="eyebrow">${o.isDemo ? "ĐƠN THỬ NGHIỆM" : o.channel === "messenger" ? "BẢN SOẠN MESSENGER" : "ĐƠN HÀNG ĐÃ LƯU"}</p><h2>${esc(o.code)}</h2><p class="order-status">${esc(statusNames[o.status])}</p><p class="dialog-note">${o.status === "draft" ? "Website chỉ lưu bản soạn. Việc mở Messenger không xác nhận bạn đã gửi hoặc quán đã nhận đơn." : o.isDemo ? "Đơn thử không giao hàng và không thu tiền." : "Quán xác nhận đơn qua Messenger. Website không tự xác nhận thanh toán."}</p><ul class="order-lines">${o.items.map((i) => `<li>${i.quantity} × ${esc(i.name)} · ${i.size} · ${esc(sugarNames[i.sugar])}${i.extras?.length ? `<small>${i.extras.map((e) => esc(e.name)).join(" · ")}</small>` : ""}<strong>${money(i.lineTotal)}</strong></li>`).join("")}</ul><p>Tiền món: ${money(o.subtotal)}</p><p>Phí giao dự kiến: ${money(o.shippingFee)}</p><h3 class="order-total">Tổng dự kiến: ${money(o.total)}</h3><p>${esc(o.customerName)} · ${esc(o.phone)}</p><p>${o.fulfillment === "delivery" ? esc(o.address) : "Nhận tại quán"}</p>${o.requestedTime ? `<p>Giờ nhận mong muốn: ${esc(o.requestedTime)}</p>` : ""}<button class="button primary" id="refresh-order">Cập nhật trạng thái</button>`;
  $("#refresh-order").addEventListener("click", async () => {
    try {
      renderOrder((await api("/api/orders/" + encodeURIComponent(o.id))).order);
    } catch (e) {
      notify(e.message);
    }
  });
}
$("#my-orders").addEventListener("click", async () => {
  $("#orders-content").textContent = "Đang tải đơn hàng...";
  $("#orders-dialog").showModal();
  try {
    const data = await api("/api/orders");
    $("#orders-content").innerHTML =
      "<h2>Đơn của tôi</h2>" +
      (data.orders.length
        ? data.orders
            .map(
              (o) =>
                `<button class="order-list-button" data-order="${esc(o.id)}"><b>${esc(o.code)}</b><span>${esc(statusNames[o.status])} · ${money(o.total)}${o.isDemo ? " · Đơn thử" : ""}</span></button>`,
            )
            .join("")
        : "<p>Bạn chưa có đơn hàng.</p>");
    $$("[data-order]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          renderOrder(
            (await api("/api/orders/" + encodeURIComponent(b.dataset.order)))
              .order,
          );
        } catch (e) {
          notify(e.message);
        }
      }),
    );
  } catch (e) {
    $("#orders-content").innerHTML =
      `<h2>Đơn của tôi</h2><p>${esc(e.message)}</p>`;
  }
});
$$("[data-category]").forEach((b) =>
  b.addEventListener("click", () => {
    state.category = b.dataset.category;
    $$("[data-category]").forEach((x) => {
      x.classList.toggle("active", x === b);
      x.setAttribute("aria-pressed", String(x === b));
    });
    renderProducts();
  }),
);
$("#menu-search").addEventListener("input", (e) => {
  state.search = e.target.value;
  renderProducts();
});
$("#menu-search-clear").addEventListener("click", () => {
  state.search = "";
  $("#menu-search").value = "";
  renderProducts();
  $("#menu-search").focus({ preventScroll: true });
});
$("#menu-search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  $("#menu-search").blur();
});

// Safari can keep the layout viewport tall while its keyboard covers the screen.
// Size and lift phone sheets using the visible viewport, without intercepting zoom.
let viewportFrame;
function updateDialogViewport() {
  cancelAnimationFrame(viewportFrame);
  viewportFrame = requestAnimationFrame(() => {
    const root = document.documentElement;
    if (!matchMedia("(max-width: 760px), (max-width: 1024px) and (pointer: coarse)").matches) {
      root.style.removeProperty("--mobile-visible-height");
      root.style.removeProperty("--mobile-visible-bottom");
      root.classList.remove("compact-dialog-viewport");
      return;
    }
    const view = window.visualViewport;
    const box = view && dialogViewport(innerHeight, view.height, view.offsetTop, view.scale);
    if (!box) return;
    root.style.setProperty("--mobile-visible-height", `${box.height}px`);
    root.style.setProperty("--mobile-visible-bottom", `${box.bottom}px`);
    root.classList.toggle("compact-dialog-viewport", box.height < 500);
  });
}
window.visualViewport?.addEventListener("resize", updateDialogViewport);
window.visualViewport?.addEventListener("scroll", updateDialogViewport);
window.addEventListener("resize", updateDialogViewport);
updateDialogViewport();
$("#bag-open").addEventListener("click", () => $("#bag-dialog").showModal());
$("#sticky-bag").addEventListener("click", () => $("#bag-dialog").showModal());
$("#checkout-open").addEventListener("click", openCheckout);
$("#fulfillment").addEventListener("change", updateFulfillment);
$$('[name="paymentMethod"]').forEach((r) =>
  r.addEventListener("change", updateBank),
);
$("#checkout-back").addEventListener("click", () => {
  $("#checkout-dialog").close();
  $("#bag-dialog").showModal();
});
$("#clear-bag").addEventListener("click", () => {
  state.bag = [];
  state.pending = null;
  persist();
  renderBag();
  $("#bag-continue").focus({ preventScroll: true });
});
$("#bag-continue").addEventListener("click", () => {
  $("#bag-dialog").close();
  $("#menu").scrollIntoView({ behavior: "smooth" });
});
$$(".dialog-close").forEach((b) =>
  b.addEventListener("click", () => b.closest("dialog").close()),
);
$$("dialog").forEach((d) => {
  d.addEventListener("click", (e) => {
    const box = d.getBoundingClientRect();
    if (
      e.target === d &&
      (e.clientX < box.left ||
        e.clientX > box.right ||
        e.clientY < box.top ||
        e.clientY > box.bottom)
    )
      d.close();
  });
  new MutationObserver(() =>
    document.body.classList.toggle(
      "dialog-open",
      $$("dialog[open]").length > 0,
    ),
  ).observe(d, { attributes: true, attributeFilter: ["open"] });
});
const url = new URL(location.href);
if (url.searchParams.has("theme") || url.searchParams.has("embed")) {
  url.searchParams.delete("theme");
  url.searchParams.delete("embed");
  history.replaceState(null, "", url);
}
renderBag();
$("#products").innerHTML = '<p class="menu-empty">Đang tải menu...</p>';
loadMenu().catch((e) => {
  $("#menu-result-count").textContent = "Chưa tải được menu";
  $("#products").innerHTML =
    `<p class="menu-empty">${esc(e.message)} <button id="retry-menu" class="text-link">Thử lại</button></p>`;
  $("#retry-menu").addEventListener("click", () => location.reload());
});
