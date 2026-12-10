import { contentGroups, contentFields } from "/content-schema.js";
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) =>
  String(v ?? "").replace(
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
const names = {
  draft: "Bản soạn Messenger · chưa xác nhận",
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  preparing: "Đang pha chế",
  ready: "Sẵn sàng nhận / giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};
const transitions = {
  draft: ["confirmed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
let products = [],
  editingExtras = [],
  orders = [],
  offset = 0,
  nextOffset = null;
function message(text, error = false) {
  $("#admin-status").textContent = text;
  $("#admin-status").classList.toggle("form-error", error);
}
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
    throw Error("Phiên đăng nhập chưa sẵn sàng. Tải lại trang để đăng nhập.");
  const data = await res.json();
  if (!res.ok) throw Error(data.error ?? "Yêu cầu thất bại.");
  return data;
}
function formValue(form, name) {
  return form.elements.namedItem(name);
}
async function loadOrders(more = false) {
  try {
    message("Đang tải đơn...");
    const status = $("#order-filter").value;
    const data = await api(
      "/api/admin/orders?offset=" +
        (more ? nextOffset : 0) +
        (status ? "&status=" + status : ""),
    );
    orders = more ? [...orders, ...data.orders] : data.orders;
    nextOffset = data.nextOffset;
    $("#load-more").hidden = nextOffset === null;
    renderOrders();
    message("Đã cập nhật danh sách đơn.");
  } catch (e) {
    message(e.message, true);
  }
}
function renderOrders() {
  $("#admin-order-list").innerHTML = orders.length
    ? orders
        .map(
          (o) =>
            `<article class="admin-card"><div class="admin-order-heading"><div><h2>${esc(o.code)}</h2><p>${new Date(o.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}${o.isDemo ? " · ĐƠN THỬ" : ""}</p></div><strong>${esc(names[o.status])}</strong></div><p>${esc(o.customerName)} · ${esc(o.phone)}</p><p>${o.fulfillment === "delivery" ? "Giao đến: " + esc(o.address) : "Nhận tại quán"}</p><p>${esc(o.note)}</p><p>Giờ nhận mong muốn: ${esc(o.requestedTime || "Sớm nhất có thể")} · Thanh toán dự kiến: ${o.paymentMethod === "bank_transfer" ? "Chuyển khoản, chưa xác nhận" : "Tiền mặt"}</p>${o.status === "draft" ? '<p class="dialog-note">Chỉ là bản soạn. Hãy kiểm tra tin nhắn Messenger trước khi xác nhận; website không biết khách đã gửi chat hay chưa.</p>' : ""}<ul class="order-lines">${o.items.map((i) => `<li>${i.quantity} × ${esc(i.name)} · ${i.size} · ${esc({ regular: "Đường thường", less: "Ít đường", none: "Không đường", extra: "Thêm đường" }[i.sugar] ?? i.sugar)}${i.extras?.length ? `<small>${i.extras.map((e) => esc(e.name) + " (+" + money(e.price) + ")").join(" · ")}</small>` : ""}<strong>${money(i.lineTotal)}</strong></li>`).join("")}</ul><p>Tiền món ${money(o.subtotal)} · Phí giao ${money(o.shippingFee)}</p><h3>Tổng ${money(o.total)}</h3><div class="admin-order-actions">${transitions[o.status].length ? `<label>Chuyển trạng thái<select data-next="${esc(o.id)}">${transitions[o.status].map((s) => `<option value="${s}">${names[s]}</option>`).join("")}</select></label><button class="button primary" data-update="${esc(o.id)}">Cập nhật</button>` : ""}<button class="text-link" data-history="${esc(o.id)}">Lịch sử</button></div><div id="history-${esc(o.id)}"></div></article>`,
        )
        .join("")
    : '<p class="empty-note">Chưa có đơn trong nhóm này.</p>';
  $$("[data-update]").forEach((b) =>
    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const o = orders.find((o) => o.id === b.dataset.update);
        const status = $(`[data-next="${o.id}"]`).value;
        await api("/api/admin/orders/" + o.id + "/status", {
          method: "PATCH",
          body: JSON.stringify({ status, version: o.version }),
        });
        await loadOrders();
      } catch (e) {
        message(e.message, true);
      } finally {
        b.disabled = false;
      }
    }),
  );
  $$("[data-history]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        const data = await api(
          "/api/admin/orders/" + b.dataset.history + "/events",
        );
        $("#history-" + b.dataset.history).innerHTML =
          "<ul>" +
          data.events
            .map(
              (e) =>
                `<li>${esc(names[e.from_status] ?? "Tạo đơn")} → ${esc(names[e.to_status])} · ${new Date(e.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</li>`,
            )
            .join("") +
          "</ul>";
      } catch (e) {
        message(e.message, true);
      }
    }),
  );
}
async function loadProducts() {
  const data = await api("/api/admin/products");
  products = data.products;
  $("#seed-menu").hidden = products.length > 0;
  $("#import-thaiyen").hidden = products.some(p => p.id.startsWith("thaiyen-"));
  $("#admin-product-list").innerHTML = products.length
    ? products
        .map(
          (p) =>
            `<button class="admin-product-button" data-edit="${esc(p.id)}"><strong>${esc(p.name)}</strong><span>${(p.availableSizes ?? ["M", "L"]).map(size => size + " " + money(size === "M" ? p.priceM : p.priceL)).join(" · ")}</span><small>${p.active ? "Đang hiển thị" : "Đã ẩn"}${p.isDemo ? " · Minh họa" : ""}</small></button>`,
        )
        .join("")
    : "<p>Menu trống. Thêm món thật hoặc nạp ba món minh họa để kiểm thử.</p>";
  $$("[data-edit]").forEach((b) =>
    b.addEventListener("click", () =>
      editProduct(products.find((p) => p.id === b.dataset.edit)),
    ),
  );
}
function editProduct(p) {
  const f = $("#product-editor");
  f.reset();
  f.hidden = false;
  $("#editor-title").textContent = p ? "Sửa món" : "Món mới";
  const values = p ?? {
    id: "",
    version: "",
    name: "",
    category: "coffee",
    description: "",
    priceM: "",
    priceL: "",
    sortOrder: 0,
    imageCrop: "coffee",
    imageUrl: "",
    active: true,
    isDemo: true,
  };
  for (const [k, v] of Object.entries(values)) {
    const field = f.elements.namedItem(k);
    if (!field) continue;
    if (field.type === "checkbox") field.checked = v;
    else field.value = v;
  }
  f.elements.sizeMode.value = (p?.availableSizes ?? ["M", "L"]).join(",");
  updateSizeFields();
  formValue(f, "name").focus();
  $("#archive-product").hidden = !p || !p.active;
  updateImagePreview($("#product-image-preview"), values.imageUrl);
  editingExtras = (p?.extras ?? []).map((extra) => ({ ...extra }));
  renderExtrasEditor();
}
function updateSizeFields() {
  const f = $("#product-editor"), sizes = f.elements.sizeMode.value.split(",");
  for (const size of ["M", "L"]) {
    const input = f.elements["price" + size];
    input.disabled = !sizes.includes(size);
    input.required = sizes.includes(size);
    input.closest("label").hidden = !sizes.includes(size);
  }
}
$("[name=sizeMode]").addEventListener("change", updateSizeFields);
function renderExtrasEditor() {
  $("#extra-editor-list").innerHTML = editingExtras
    .map(
      (extra, i) =>
        `<div class="extra-editor-row" data-extra-row="${i}"><label>Tên tùy chọn<input data-extra-field="name" value="${esc(extra.name)}" maxlength="80" required></label><div class="field-pair"><label>Nhóm<select data-extra-field="group"><option value="strength" ${extra.group === "strength" ? "selected" : ""}>Độ đậm</option><option value="topping" ${extra.group === "topping" ? "selected" : ""}>Topping</option></select></label><label>Giá thêm / ly<input data-extra-field="price" type="number" min="0" max="1000000" step="1000" value="${extra.price}" required></label></div><button type="button" data-remove-extra="${i}" class="text-link">Bỏ tùy chọn</button></div>`,
    )
    .join("");
  $$("[data-extra-field]").forEach((field) =>
    field.addEventListener("input", () => {
      const row =
        editingExtras[
          Number(field.closest("[data-extra-row]").dataset.extraRow)
        ];
      row[field.dataset.extraField] =
        field.dataset.extraField === "price"
          ? Number(field.value)
          : field.value;
    }),
  );
  $$("[data-remove-extra]").forEach((button) =>
    button.addEventListener("click", () => {
      editingExtras.splice(Number(button.dataset.removeExtra), 1);
      renderExtrasEditor();
    }),
  );
  $("#add-extra").disabled = editingExtras.length >= 12;
}
$("#add-extra").addEventListener("click", () => {
  if (editingExtras.length >= 12) return;
  editingExtras.push({
    id: "extra-" + crypto.randomUUID(),
    name: "",
    group: "topping",
    price: 0,
  });
  renderExtrasEditor();
});
$("#product-editor").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.currentTarget,
    b = $('[type="submit"]', f);
  b.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(f));
    for (const k of ["priceM", "priceL", "sortOrder", "version"])
      data[k] = Number(data[k]);
    data.availableSizes = f.elements.sizeMode.value.split(",");
    delete data.sizeMode;
    if (!data.availableSizes.includes("M")) data.priceM = data.priceL;
    if (!data.availableSizes.includes("L")) data.priceL = data.priceM;
    data.active = formValue(f, "active").checked;
    data.isDemo = formValue(f, "isDemo").checked;
    data.extras = editingExtras;
    const saved = await api(
      data.id
        ? "/api/admin/products/" + encodeURIComponent(data.id)
        : "/api/admin/products",
      { method: data.id ? "PATCH" : "POST", body: JSON.stringify(data) },
    );
    await loadProducts();
    editProduct(saved.product);
    message("Đã lưu món. Website sẽ lấy menu mới từ server.");
  } catch (e) {
    message(e.message, true);
  } finally {
    b.disabled = false;
  }
});
async function loadSettings() {
  const data = await api("/api/admin/settings");
  const f = $("#settings-form");
  for (const [k, v] of Object.entries(data.settings)) {
    const field = f.elements.namedItem(k);
    if (!field) continue;
    if (field.type === "checkbox") field.checked = v;
    else field.value = v;
  }
}
$("#settings-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.currentTarget,
    b = $('[type="submit"]', f);
  b.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(f));
    for (const k of [
      "demo_mode",
      "accepting_orders",
      "pickup_enabled",
      "delivery_enabled",
    ])
      data[k] = formValue(f, k).checked;
    data.delivery_fee_vnd = Number(data.delivery_fee_vnd);
    await api("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    message("Đã lưu thiết lập.");
  } catch (e) {
    message(e.message, true);
  } finally {
    b.disabled = false;
  }
});
$("#new-product").addEventListener("click", () => editProduct());
$("#import-thaiyen").addEventListener("click", async (e) => {
  e.currentTarget.disabled = true;
  try {
    const result = await api("/api/admin/menu-imports/thaiyen", {method:"POST", body:JSON.stringify({confirmSource:"thaiyen-2026-11-20"})});
    await loadProducts();
    message(`Đã nạp ${result.imported} món tham khảo. Hãy chốt tên, giá và ảnh AROFINE trước khi bán thật.`);
  } catch (error) { message(error.message, true); }
  finally { $("#import-thaiyen").disabled = false; }
});
$("#seed-menu").addEventListener("click", async () => {
  try {
    await api("/api/admin/bootstrap", { method: "POST", body: "{}" });
    await loadProducts();
    await loadSettings();
    message("Đã nạp menu minh họa; chưa bán hàng thật.");
  } catch (e) {
    message(e.message, true);
  }
});
$("#refresh-orders").addEventListener("click", () => loadOrders());
$("#order-filter").addEventListener("change", () => loadOrders());
$("#load-more").addEventListener("click", () => loadOrders(true));
$$("[data-tab]").forEach((b) =>
  b.addEventListener("click", async () => {
    $$("[data-tab]").forEach(
      (x) => (
        x.classList.toggle("active", x === b),
        x.setAttribute("aria-pressed", String(x === b))
      ),
    );
    for (const t of ["orders", "products", "settings", "content", "media"])
      $("#admin-" + t).hidden = t !== b.dataset.tab;
    try {
      if (b.dataset.tab === "orders") await loadOrders();
      if (b.dataset.tab === "products") await loadProducts();
      if (b.dataset.tab === "settings") await loadSettings();
      if (b.dataset.tab === "content" && !contentLoaded) await loadContent();
      if (b.dataset.tab === "media") await loadMedia();
    } catch (e) {
      message(e.message, true);
    }
  }),
);
$("#owner-logout")?.addEventListener("click", async () => {
  try { await api("/api/auth/logout", { method: "POST", body: JSON.stringify({}) }); location.replace("/admin/login"); }
  catch (error) { message(error.message, true); }
});
$("#owner-password-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget, message = $("#owner-password-status"), button = form.querySelector("button");
  button.disabled = true;
  try {
    await api("/api/auth/password", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    form.reset(); message.textContent = "Đã đổi mật khẩu và đăng xuất các phiên khác.";
  } catch (error) { message.textContent = error.message; }
  finally { button.disabled = false; }
});
api("/api/session")
  .then(async (s) => {
    if (!s.isAdmin) {
      $("#admin-access").innerHTML = s.signedIn
        ? "<h1>Không có quyền quản trị</h1><p>Tài khoản này chưa nằm trong danh sách quản trị của quán.</p>"
        : '<h1>Đăng nhập quản trị</h1><p>Dùng tài khoản chủ quán đã được cấp quyền.</p><a class="button primary" href="/admin/login" target="_top">Đăng nhập chủ quán</a>';
      return;
    }
    $("#admin-access").hidden = true;
    $("#admin-workspace").hidden = false;
    await loadOrders();
  })
  .catch((e) => {
    $("#admin-access").textContent = e.message;
  });

let contentLoaded = false,
  contentVersion = 0,
  contentDirty = false,
  contentBusy = false;
function updateImagePreview(img, value) {
  const safe =
    /^https:\/\//.test(value ?? "") || /^\/(assets|media)\//.test(value ?? "");
  img.hidden = !safe;
  if (safe) img.src = value;
  else img.removeAttribute("src");
}
async function uploadImage(file) {
  if (!file) throw Error("Chọn một ảnh để tải lên.");
  if (file.size > 4 * 1024 * 1024) throw Error("Ảnh tối đa 4 MB.");
  const body = new FormData();
  body.append("file", file);
  const response = await fetch("/api/admin/media", {
    method: "POST",
    credentials: "same-origin",
    headers: { "x-arofine-client": "1" },
    body,
  });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("Phiên đăng nhập chưa sẵn sàng. Hãy tải lại trang.");
  const data = await response.json();
  if (!response.ok) throw Error(data.error ?? "Chưa tải được ảnh.");
  return data.image;
}
$("#product-image-file").addEventListener("change", async (e) => {
  const field = e.currentTarget;
  field.disabled = true;
  try {
    message("Đang tải ảnh món...");
    const image = await uploadImage(field.files[0]);
    formValue($("#product-editor"), "imageUrl").value = image.url;
    updateImagePreview($("#product-image-preview"), image.url);
    message("Đã tải ảnh. Bấm Lưu món để áp dụng.");
  } catch (error) {
    message(error.message, true);
  } finally {
    field.disabled = false;
    field.value = "";
  }
});
formValue($("#product-editor"), "imageUrl").addEventListener("input", (e) =>
  updateImagePreview($("#product-image-preview"), e.target.value),
);
$("#archive-product").addEventListener("click", async (e) => {
  const f = $("#product-editor"),
    p = products.find((p) => p.id === formValue(f, "id").value);
  if (!p) return;
  e.currentTarget.disabled = true;
  try {
    const data = await api("/api/admin/products/" + p.id, {
      method: "PATCH",
      body: JSON.stringify({ ...p, active: false }),
    });
    await loadProducts();
    editProduct(data.product);
    message(
      "Đã ẩn món khỏi website. Anh có thể bật lại Đang bán / hiển thị bất cứ lúc nào.",
    );
  } catch (error) {
    message(error.message, true);
  } finally {
    e.target.disabled = false;
  }
});
function markContentDirty() {
  contentDirty = true;
  $("#content-state").textContent = "Có thay đổi chưa lưu";
  $("#preview-content").setAttribute("aria-disabled", "true");
}
function contentValues() {
  const f = $("#content-form");
  return Object.fromEntries(
    contentFields.map((field) => [
      field.key,
      field.type === "boolean"
        ? formValue(f, field.key).checked
        : formValue(f, field.key).value,
    ]),
  );
}
function renderContent(data) {
  contentVersion = data.version;
  contentDirty = false;
  contentLoaded = true;
  $("#content-state").textContent = data.publishedAt
    ? "Đã lưu · Xuất bản gần nhất " +
      new Date(data.publishedAt).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
      })
    : "Chưa xuất bản nội dung tùy chỉnh";
  $("#preview-content").setAttribute("aria-disabled", String(!data.version));
  $("#content-groups").innerHTML = contentGroups
    .map(
      (group, index) =>
        `<details class="cms-group" ${index === 0 ? "open" : ""}><summary>${esc(group.title)}</summary><div class="cms-group-body">${group.fields
          .map((field) => {
            const value = data.draft[field.key];
            if (field.type === "boolean")
              return `<label class="checkbox-label"><input name="${field.key}" type="checkbox" ${value ? "checked" : ""}> ${esc(field.label)}</label>`;
            if (field.type === "textarea")
              return `<label>${esc(field.label)}<textarea name="${field.key}" maxlength="${field.max}">${esc(value)}</textarea></label>`;
            const input = `<label>${esc(field.label)}<input name="${field.key}" value="${esc(value)}" maxlength="${field.max}" ${field.key === "page_title" ? "required" : ""}></label>`;
            return field.type === "image"
              ? `<div class="cms-image-field">${input}<label class="upload-label">Chọn ảnh từ máy<input type="file" data-content-upload="${field.key}" accept="image/png,image/jpeg,image/webp"></label><img class="editor-image-preview" data-content-image="${field.key}" alt="Xem trước ${esc(field.label)}" hidden></div>`
              : input;
          })
          .join("")}</div></details>`,
    )
    .join("");
  for (const field of contentFields) {
    const control = formValue($("#content-form"), field.key);
    control.addEventListener("input", () => {
      markContentDirty();
      if (field.type === "image")
        updateImagePreview(
          $(`[data-content-image="${field.key}"]`),
          control.value,
        );
    });
    if (field.type === "image")
      updateImagePreview(
        $(`[data-content-image="${field.key}"]`),
        data.draft[field.key],
      );
  }
  $$("[data-content-upload]").forEach((input) =>
    input.addEventListener("change", async () => {
      input.disabled = true;
      try {
        message("Đang tải ảnh...");
        const image = await uploadImage(input.files[0]);
        formValue($("#content-form"), input.dataset.contentUpload).value =
          image.url;
        updateImagePreview(
          $(`[data-content-image="${input.dataset.contentUpload}"]`),
          image.url,
        );
        markContentDirty();
        message("Ảnh đã sẵn sàng trong bản nháp. Lưu bản nháp rồi xem trước.");
      } catch (e) {
        message(e.message, true);
      } finally {
        input.disabled = false;
        input.value = "";
      }
    }),
  );
}
async function loadContent() {
  message("Đang tải nội dung...");
  renderContent(await api("/api/admin/content"));
  message("Chỉ anh xem và sửa được bản nháp này.");
}
async function saveContent() {
  const data = await api("/api/admin/content", {
    method: "PATCH",
    body: JSON.stringify({ version: contentVersion, content: contentValues() }),
  });
  renderContent(data);
  return data;
}
function contentButtons(disabled) {
  contentBusy = disabled;
  $("#save-content").disabled = disabled;
  $("#publish-content").disabled = disabled;
}
$("#content-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (contentBusy) return;
  contentButtons(true);
  try {
    await saveContent();
    message(
      "Đã lưu bản nháp. Khách chưa thấy thay đổi; anh có thể bấm Xem bản đã lưu.",
    );
  } catch (e) {
    message(e.message, true);
  } finally {
    contentButtons(false);
  }
});
$("#publish-content").addEventListener("click", async () => {
  if (contentBusy || !$("#content-form").reportValidity()) return;
  contentButtons(true);
  try {
    if (contentDirty || !contentVersion) await saveContent();
    const data = await api("/api/admin/content/publish", {
      method: "POST",
      body: JSON.stringify({ version: contentVersion }),
    });
    renderContent(data);
    message(
      "Đã xuất bản. Website bán hàng sẽ dùng nội dung mới khi tải lại trang.",
    );
  } catch (e) {
    message(e.message, true);
  } finally {
    contentButtons(false);
  }
});
$("#preview-content").addEventListener("click", (e) => {
  if (contentDirty || !contentVersion) {
    e.preventDefault();
    message(
      "Lưu bản nháp trước khi xem. Những thay đổi chưa lưu vẫn đang giữ trong form.",
      true,
    );
  }
});
$("#reload-content").addEventListener("click", async () => {
  if (contentDirty) {
    message(
      "Anh đang có thay đổi chưa lưu. Hãy lưu bản nháp hoặc tải lại cả trang nếu muốn bỏ các thay đổi đó.",
      true,
    );
    return;
  }
  try {
    await loadContent();
  } catch (e) {
    message(e.message, true);
  }
});
$("#restore-published").addEventListener("click", async () => {
  if (contentBusy) return;
  contentButtons(true);
  try {
    const current = await api("/api/admin/content");
    const data = await api("/api/admin/content", {
      method: "PATCH",
      body: JSON.stringify({
        version: contentVersion,
        content: current.published,
      }),
    });
    renderContent(data);
    message(
      "Đã tạo bản nháp từ nội dung đang hiển thị. Khách vẫn thấy bản cũ cho đến khi anh xuất bản.",
    );
  } catch (e) {
    message(e.message, true);
  } finally {
    contentButtons(false);
  }
});
window.addEventListener("beforeunload", (event) => {
  if (contentDirty) {
    event.preventDefault();
    event.returnValue = "";
  }
});
async function loadMedia() {
  const data = await api("/api/admin/media");
  $("#media-list").innerHTML = data.images.length
    ? data.images
        .map(
          (image) =>
            `<article class="media-card"><img src="${esc(image.url)}" alt="${esc(image.filename)}" loading="lazy"><div><strong>${esc(image.filename)}</strong><small>${Math.round(image.size / 1024)} KB</small><label>Đường dẫn dùng cho website<input readonly value="${esc(image.url)}" aria-label="Đường dẫn ${esc(image.filename)}"></label><button class="text-link" data-copy-media="${esc(image.url)}">Sao chép đường dẫn</button></div></article>`,
        )
        .join("")
    : '<p class="empty-note">Chưa có ảnh tải lên. Chọn ảnh từ máy để bắt đầu.</p>';
  $$("[data-copy-media]").forEach((button) =>
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copyMedia);
        message(
          "Đã sao chép đường dẫn ảnh. Dán vào trường Ảnh món hoặc Ảnh nội dung.",
        );
      } catch {
        const input = button.closest(".media-card").querySelector("input");
        input.focus();
        input.select();
        message("Đã chọn đường dẫn. Nhấn Ctrl+C hoặc ⌘C để sao chép.");
      }
    }),
  );
}
$("#library-image-file").addEventListener("change", async (e) => {
  const field = e.currentTarget;
  field.disabled = true;
  try {
    message("Đang tải ảnh...");
    await uploadImage(field.files[0]);
    await loadMedia();
    message("Đã lưu ảnh vào thư viện.");
  } catch (e) {
    message(e.message, true);
  } finally {
    field.disabled = false;
    field.value = "";
  }
});
$("#refresh-media").addEventListener("click", () =>
  loadMedia().catch((e) => message(e.message, true)),
);
