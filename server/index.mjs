import { importThaiyenMenu, thaiyenCatalog } from "./menu-import.mjs";
import {
  ApiError,
  requireValue,
  cleanText,
  integer,
  transitions,
  defaults,
  validateOrder,
  validateProduct,
  productView,
  orderView,
  priceOrder,
  seedProducts,
  messengerUrl,
  orderMessage,
} from "./domain.mjs";
import {
  contentState,
  validateContent,
  renderContentHtml,
} from "./content.mjs";
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
const all = async (db, sql, ...args) =>
  (
    await db
      .prepare(sql)
      .bind(...args)
      .all()
  ).results;
const first = (db, sql, ...args) =>
  db
    .prepare(sql)
    .bind(...args)
    .first();
const now = () => new Date().toISOString();
async function hash(value) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
async function sameSecret(a, b) {
  if (!a || !b) return false;
  const x = await hash(a),
    y = await hash(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
export async function identity(request, env) {
  // The Vercel adapter supplies a server-owned cookie/session resolver.
  // Never derive its identity from incoming platform headers.
  if (typeof env.resolveIdentity === "function") return env.resolveIdentity(request);
  const userId = request.headers.get("oai-authenticated-user-id");
  const email = request.headers
    .get("oai-authenticated-user-email")
    ?.toLowerCase();
  const allowed = String(env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const service = await sameSecret(
    request.headers.get("x-arofine-service-key"),
    env.AROFINE_SERVICE_KEY,
  );
  return {
    userId: service ? "service" : userId,
    email,
    admin: service || !!(userId && email && allowed.includes(email)),
    service,
  };
}
function mutationGuard(req, multipart = false) {
  requireValue(
    req.headers.get("x-arofine-client") === "1",
    "Thiếu thông tin xác thực yêu cầu.",
    403,
  );
  requireValue(
    multipart
      ? req.headers.get("content-type")?.startsWith("multipart/form-data;")
      : req.headers.get("content-type")?.split(";")[0] === "application/json",
    multipart ? "Yêu cầu cần file ảnh." : "Yêu cầu cần JSON.",
    415,
  );
  const origin = req.headers.get("origin");
  if (origin)
    requireValue(
      origin === new URL(req.url).origin,
      "Nguồn yêu cầu không hợp lệ.",
      403,
    );
  requireValue(
    !["cross-site"].includes(req.headers.get("sec-fetch-site")),
    "Nguồn yêu cầu không hợp lệ.",
    403,
  );
}
async function readBody(req, max = 32768) {
  const length = Number(req.headers.get("content-length") ?? 0);
  requireValue(
    Number.isFinite(length) && length <= max,
    "Dữ liệu quá lớn.",
    413,
  );
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, "Thiếu dữ liệu.");
  let bytes = 0,
    parts = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > max) {
      await reader.cancel();
      throw new ApiError(413, "Dữ liệu quá lớn.");
    }
    parts.push(value);
  }
  const buffer = new Uint8Array(bytes);
  let offset = 0;
  for (const part of parts) {
    buffer.set(part, offset);
    offset += part.length;
  }
  return buffer;
}
async function readJson(req, max = 32768) {
  const buffer = await readBody(req, max);
  try {
    return JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    throw new ApiError(400, "JSON không hợp lệ.");
  }
}
async function settings(db) {
  const rows = await all(db, "SELECT key,value FROM settings");
  const result = { ...defaults };
  for (const row of rows)
    if (row.key in result) result[row.key] = JSON.parse(row.value);
  return result;
}
const publicSettings = (s) => ({ ...s });
async function bootstrap(db) {
  const time = now();
  const queries = Object.entries(defaults).map(([key, value]) =>
    db
      .prepare(
        "INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO NOTHING",
      )
      .bind(key, JSON.stringify(value)),
  );
  for (const p of seedProducts)
    queries.push(
      db
        .prepare(
          "INSERT INTO products (id,name,category,description,price_m,price_l,active,is_demo,image_crop,image_url,extras_json,sort_order,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
        )
        .bind(
          p.id,
          p.name,
          p.category,
          p.description,
          p.priceM,
          p.priceL,
          p.active,
          p.isDemo,
          p.imageCrop,
          p.imageUrl,
          JSON.stringify(p.extras ?? []),
          p.sortOrder,
          time,
        ),
    );
  await db.batch(queries);
}
async function api(req, env) {
  const db = env.DB;
  if (!db)
    throw new ApiError(
      503,
      "Cơ sở dữ liệu chưa được kết nối.",
      "storage_unavailable",
    );
  const path = new URL(req.url).pathname;
  const method = req.method;
  const actor = await identity(req, env);
  if (!["GET", "HEAD"].includes(method))
    mutationGuard(req, path === "/api/admin/media");
  if (path.startsWith("/api/admin/") && !actor.admin)
    throw new ApiError(
      actor.userId ? 403 : 401,
      "Bạn cần tài khoản quản trị để thực hiện thao tác này.",
      "admin_required",
    );
  if (path === "/api/content" && method === "GET") {
    const s = await contentState(db);
    return json({
      content: s.published,
      version: s.publishedVersion,
      publishedAt: s.publishedAt,
    });
  }
  if (path === "/api/admin/content" && method === "GET")
    return json(await contentState(db));
  if (path === "/api/admin/content" && method === "PATCH") {
    const input = await readJson(req, 65536);
    const version = integer(input.version, 0, 2147483646);
    const content = validateContent(input.content);
    const current = await contentState(db);
    requireValue(
      current.version === version,
      "Nội dung đã được sửa ở nơi khác. Tải lại trước khi lưu.",
      409,
    );
    const result =
      version === 0
        ? await db
            .prepare(
              "INSERT INTO site_content (id,draft_json,published_json,version,published_version,updated_by,updated_at) VALUES ('homepage',?,?,1,0,?,?) ON CONFLICT(id) DO NOTHING",
            )
            .bind(
              JSON.stringify(content),
              JSON.stringify(current.published),
              actor.userId,
              now(),
            )
            .run()
        : await db
            .prepare(
              "UPDATE site_content SET draft_json=?,version=version+1,updated_by=?,updated_at=? WHERE id='homepage' AND version=?",
            )
            .bind(JSON.stringify(content), actor.userId, now(), version)
            .run();
    requireValue(
      result.meta.changes === 1,
      "Nội dung vừa thay đổi. Vui lòng tải lại.",
      409,
    );
    return json(await contentState(db));
  }
  if (path === "/api/admin/content/publish" && method === "POST") {
    const input = await readJson(req);
    const version = integer(input.version, 1, 2147483646);
    const result = await db
      .prepare(
        "UPDATE site_content SET published_json=draft_json,published_version=?,version=version+1,published_at=?,updated_by=?,updated_at=? WHERE id='homepage' AND version=?",
      )
      .bind(version, now(), actor.userId, now(), version)
      .run();
    requireValue(
      result.meta.changes === 1,
      "Bản nháp đã thay đổi. Lưu và tải lại trước khi xuất bản.",
      409,
    );
    return json(await contentState(db));
  }
  if (path === "/api/admin/media" && method === "GET") {
    const rows = await all(
      db,
      "SELECT id,filename,mime,size,created_at FROM media ORDER BY created_at DESC LIMIT 100",
    );
    return json({
      images: rows.map((row) => ({ ...row, url: "/media/" + row.id })),
    });
  }
  if (path === "/api/admin/media" && method === "POST") {
    requireValue(env.MEDIA, "Kho ảnh chưa được kết nối.", 503);
    const buffer = await readBody(req, 4 * 1024 * 1024 + 16384);
    let form;
    try {
      form = await new Response(buffer, {
        headers: { "content-type": req.headers.get("content-type") },
      }).formData();
    } catch {
      throw new ApiError(400, "File tải lên không hợp lệ.");
    }
    const file = form.get("file");
    requireValue(
      file && typeof file.arrayBuffer === "function",
      "Chọn một ảnh PNG, JPEG hoặc WebP.",
    );
    requireValue(
      file.size > 32 && file.size <= 4 * 1024 * 1024,
      "Ảnh cần lớn hơn 32 byte và tối đa 4 MB.",
      413,
    );
    const bytes = new Uint8Array(await file.arrayBuffer());
    let mime = "";
    if ([137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n)) {
      const view = new DataView(bytes.buffer),
        w = view.getUint32(16),
        h = view.getUint32(20);
      requireValue(
        w > 0 && h > 0 && w <= 10000 && h <= 10000 && w * h <= 25000000,
        "Ảnh PNG quá lớn.",
      );
      mime = "image/png";
    } else if (
      bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes[2] === 255 &&
      bytes.at(-2) === 255 &&
      bytes.at(-1) === 217
    )
      mime = "image/jpeg";
    else if (
      new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP"
    )
      mime = "image/webp";
    requireValue(
      mime,
      "Chỉ nhận nội dung ảnh PNG, JPEG hoặc WebP; không nhận SVG/HTML.",
      415,
    );
    const id = crypto.randomUUID(),
      key = "images/" + id;
    const filename = cleanText(
      String(file.name ?? "image")
        .split(/[\\/]/)
        .at(-1)
        .slice(0, 120),
      120,
    );
    await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: mime } });
    try {
      await db
        .prepare(
          "INSERT INTO media (id,object_key,filename,mime,size,owner_id,created_at) VALUES (?,?,?,?,?,?,?)",
        )
        .bind(id, key, filename, mime, file.size, actor.userId, now())
        .run();
    } catch (error) {
      await env.MEDIA.delete(key);
      throw error;
    }
    return json(
      { image: { id, url: "/media/" + id, filename, mime, size: file.size } },
      201,
    );
  }
  if (path === "/api/health" && method === "GET") {
    await first(db, "SELECT COUNT(*) AS ok FROM settings");
    return json({ ok: true, service: "arofine", version: "1.0.0" });
  }
  if (path === "/api/session" && method === "GET")
    return json({ signedIn: !!actor.userId, isAdmin: actor.admin });
  if (path === "/api/menu" && method === "GET") {
    const config = await settings(db);
    const rows = await all(
      db,
      config.demo_mode
        ? "SELECT * FROM products WHERE active=1 ORDER BY sort_order,id"
        : "SELECT * FROM products WHERE active=1 AND is_demo=0 ORDER BY sort_order,id",
    );
    return json({
      products: rows.map(productView),
      settings: publicSettings(config),
      initialized: !!rows.length,
    });
  }
  if (path === "/api/admin/menu-imports/thaiyen" && method === "GET")
    return json({source: thaiyenCatalog.id, sourceUrl: thaiyenCatalog.sourceUrl,
      effectiveDate: thaiyenCatalog.effectiveDate, products: thaiyenCatalog.products});
  if (path === "/api/admin/menu-imports/thaiyen" && method === "POST") {
    const body = await readJson(req);
    requireValue(body.confirmSource === thaiyenCatalog.id, "Kiểm tra và chọn đúng nguồn menu.");
    requireValue((await settings(db)).demo_mode, "Chỉ nạp menu tham khảo trong chế độ thử.", 409);
    return json(await importThaiyenMenu(db));
  }
  if (path === "/api/admin/bootstrap" && method === "POST") {
    await readJson(req);
    await bootstrap(db);
    return json({ ok: true });
  }
  if (path === "/api/admin/products" && method === "GET")
    return json({
      products: (
        await all(db, "SELECT * FROM products ORDER BY sort_order,id")
      ).map(productView),
    });
  if (path === "/api/admin/products" && method === "POST") {
    const body = await readJson(req),
      p = validateProduct(body),
      id = "product-" + crypto.randomUUID();
    await db
      .prepare(
        "INSERT INTO products (id,name,category,description,price_m,price_l,active,is_demo,image_crop,image_url,extras_json,sort_order,updated_at,available_sizes_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .bind(
        id,
        p.name,
        p.category,
        p.description,
        p.priceM,
        p.priceL,
        p.active,
        p.isDemo,
        p.imageCrop,
        p.imageUrl,
        JSON.stringify(p.extras),
        p.sortOrder,
        now(),
        JSON.stringify(p.availableSizes),
      )
      .run();
    return json(
      {
        product: productView(
          await first(db, "SELECT * FROM products WHERE id=?", id),
        ),
      },
      201,
    );
  }
  const productMatch = path.match(
    /^\/api\/admin\/products\/([a-z0-9-]{1,64})$/,
  );
  if (productMatch && method === "PATCH") {
    const body = await readJson(req);
    const existing = await first(db, "SELECT * FROM products WHERE id=?", productMatch[1]);
    requireValue(existing, "Không tìm thấy món.", 404);
    const p = validateProduct({...body, availableSizes: Object.hasOwn(body, "availableSizes")
      ? body.availableSizes : JSON.parse(existing.available_sizes_json)}),
      version = integer(body.version, 1, 2147483647);
    const result = await db
      .prepare(
        "UPDATE products SET name=?,category=?,description=?,price_m=?,price_l=?,active=?,is_demo=?,image_crop=?,image_url=?,extras_json=?,sort_order=?,available_sizes_json=?,version=version+1,updated_at=? WHERE id=? AND version=?",
      )
      .bind(
        p.name,
        p.category,
        p.description,
        p.priceM,
        p.priceL,
        p.active,
        p.isDemo,
        p.imageCrop,
        p.imageUrl,
        JSON.stringify(p.extras),
        p.sortOrder,
        JSON.stringify(p.availableSizes),
        now(),
        productMatch[1],
        version,
      )
      .run();
    requireValue(
      result.meta.changes === 1,
      "Món đã được người khác sửa. Vui lòng tải lại.",
      409,
    );
    return json({
      product: productView(
        await first(db, "SELECT * FROM products WHERE id=?", productMatch[1]),
      ),
    });
  }
  if (path === "/api/admin/settings" && method === "GET")
    return json({ settings: await settings(db) });
  if (path === "/api/admin/settings" && method === "PATCH") {
    const input = await readJson(req);
    const s = {};
    for (const k of [
      "demo_mode",
      "accepting_orders",
      "pickup_enabled",
      "delivery_enabled",
    ]) {
      requireValue(typeof input[k] === "boolean", "Thiết lập không hợp lệ.");
      s[k] = input[k];
    }
    s.delivery_fee_vnd = integer(input.delivery_fee_vnd, 0, 10000000);
    for (const key of ["pickup_address", "shop_phone", "shop_hours"])
      s[key] = cleanText(
        input[key] ?? "",
        key === "pickup_address" ? 300 : 100,
        false,
      );
    s.messenger_url = messengerUrl(input.messenger_url);
    for (const key of ["bank_name", "bank_account", "bank_holder"])
      s[key] = cleanText(input[key] ?? "", 100, false);
    requireValue(
      !s.bank_account || /^[a-zA-Z0-9 -]{4,40}$/.test(s.bank_account),
      "Số tài khoản không hợp lệ.",
    );
    const bankFields = [s.bank_name, s.bank_account, s.bank_holder].filter(
      Boolean,
    ).length;
    requireValue(
      bankFields === 0 || bankFields === 3,
      "Điền đủ ngân hàng, số tài khoản, tên chủ tài khoản hoặc để trống cả ba.",
    );
    requireValue(
      s.pickup_enabled || s.delivery_enabled,
      "Cần bật ít nhất một cách nhận hàng.",
    );
    if (!s.demo_mode) {
      requireValue(
        s.pickup_address && s.shop_phone,
        "Cần địa chỉ và số liên hệ thật trước khi bán.",
      );
      requireValue(
        /^(?:0[35789]\d{8}|\+84[35789]\d{8})$/.test(
          s.shop_phone.replace(/[\s()-]/g, ""),
        ),
        "Số liên hệ quán không hợp lệ.",
      );
      const count = await first(
        db,
        "SELECT COUNT(*) AS count FROM products WHERE active=1 AND is_demo=0",
      );
      requireValue(
        count.count > 0,
        "Cần ít nhất một món thật đang bán trước khi tắt chế độ thử.",
      );
    }
    await db.batch(
      Object.entries(s).map(([k, v]) =>
        db
          .prepare(
            "INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
          )
          .bind(k, JSON.stringify(v)),
      ),
    );
    return json({ settings: s });
  }
  if (path === "/api/checkout/preview" && method === "POST") {
    const input = await readJson(req);
    const body = validateOrder({ ...input, channel: "messenger" });
    const s = await settings(db);
    requireValue(
      body.paymentMethod !== "bank_transfer" ||
        (s.bank_name && s.bank_account && s.bank_holder),
      "Quán chưa cấu hình chuyển khoản. Vui lòng chọn tiền mặt.",
      409,
    );
    const priced = priceOrder(
      body,
      await all(db, "SELECT * FROM products WHERE active=1"),
      s,
    );
    const preview = { ...body, ...priced, isDemo: s.demo_mode };
    return json({
      preview,
      message: orderMessage(preview, s),
      messengerUrl: s.messenger_url,
      handoffReady: !!s.messenger_url,
    });
  }
  if (path === "/api/orders" && method === "POST") {
    requireValue(!!actor.userId, "Đăng nhập để lưu đơn hàng.", 401);
    const body = validateOrder(await readJson(req));
    const key = req.headers.get("idempotency-key");
    requireValue(
      typeof key === "string" && /^[a-zA-Z0-9_-]{16,80}$/.test(key),
      "Thiếu mã chống tạo trùng đơn.",
      400,
    );
    const requestHash = await hash(JSON.stringify(body));
    const s = await settings(db);
    const resultBody = (row, replayed) => {
      const order = orderView(row);
      return {
        order,
        replayed,
        message: orderMessage(order, s),
        messengerUrl: s.messenger_url,
      };
    };
    const existing = await first(
      db,
      "SELECT * FROM orders WHERE owner_id=? AND idempotency_key=?",
      actor.userId,
      key,
    );
    if (existing) {
      requireValue(
        existing.request_hash === requestHash,
        "Mã đơn đã dùng cho nội dung khác.",
        409,
      );
      return json(resultBody(existing, true));
    }
    requireValue(
      body.channel !== "messenger" || s.messenger_url,
      "Quán chưa cấu hình Messenger nhận đơn. Nội dung vẫn có thể xem và sao chép.",
      409,
    );
    requireValue(
      body.paymentMethod !== "bank_transfer" ||
        (s.bank_name && s.bank_account && s.bank_holder),
      "Quán chưa cấu hình chuyển khoản. Vui lòng chọn tiền mặt.",
      409,
    );
    const products = await all(db, "SELECT * FROM products WHERE active=1");
    const priced = priceOrder(body, products, s);
    const time = Date.now(),
      bucket = Math.floor(time / 3600000),
      limitKey = actor.userId + ":" + bucket;
    const rate = await db
      .prepare(
        "INSERT INTO rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=rate_limits.count+1 WHERE rate_limits.count<10 RETURNING count",
      )
      .bind(limitKey, (bucket + 24) * 3600000)
      .first();
    requireValue(rate, "Bạn đã tạo nhiều đơn. Vui lòng thử lại sau.", 429);
    await db
      .prepare("DELETE FROM rate_limits WHERE expires_at<?")
      .bind(time)
      .run();
    const id = crypto.randomUUID(),
      code = "ARO-" + id.replaceAll("-", "").slice(0, 10).toUpperCase(),
      date = now();
    const initialStatus = body.channel === "messenger" ? "draft" : "pending";
    const guards = [],
      guardArgs = [];
    for (const item of body.items) {
      guards.push(
        "EXISTS (SELECT 1 FROM products WHERE id=? AND version=? AND active=1" +
          (s.demo_mode ? "" : " AND is_demo=0") +
          ")",
      );
      guardArgs.push(item.productId, item.productVersion);
    }
    for (const k of [
      "accepting_orders",
      "demo_mode",
      "pickup_enabled",
      "delivery_enabled",
      "delivery_fee_vnd",
      ...(body.channel === "messenger" ? ["messenger_url"] : []),
      ...(body.paymentMethod === "bank_transfer"
        ? ["bank_name", "bank_account", "bank_holder"]
        : []),
    ]) {
      guards.push("COALESCE((SELECT value FROM settings WHERE key=?),?)=?");
      guardArgs.push(k, JSON.stringify(defaults[k]), JSON.stringify(s[k]));
    }
    const insert = db
      .prepare(
        "INSERT INTO orders (id,code,owner_id,idempotency_key,request_hash,status,customer_name,phone,address,fulfillment,note,requested_time,payment_method,channel,items_json,subtotal,shipping_fee,total,is_demo,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE " +
          guards.join(" AND ") +
          " ON CONFLICT(owner_id,idempotency_key) DO NOTHING",
      )
      .bind(
        id,
        code,
        actor.userId,
        key,
        requestHash,
        initialStatus,
        body.customerName,
        body.phone,
        body.address,
        body.fulfillment,
        body.note,
        body.requestedTime,
        body.paymentMethod,
        body.channel,
        JSON.stringify(priced.items),
        priced.subtotal,
        priced.shippingFee,
        priced.total,
        s.demo_mode ? 1 : 0,
        date,
        date,
        ...guardArgs,
      );
    await db.batch([
      insert,
      db
        .prepare(
          "INSERT INTO order_events (id,order_id,actor_id,from_status,to_status,created_at) SELECT ?,id,?,?,?,? FROM orders WHERE id=?",
        )
        .bind(crypto.randomUUID(), actor.userId, "", initialStatus, date, id),
    ]);
    const order = await first(
      db,
      "SELECT * FROM orders WHERE owner_id=? AND idempotency_key=?",
      actor.userId,
      key,
    );
    requireValue(
      order,
      "Menu hoặc thiết lập vừa thay đổi. Vui lòng kiểm tra lại giỏ.",
      409,
    );
    requireValue(
      order.request_hash === requestHash,
      "Mã đơn đã dùng cho nội dung khác.",
      409,
    );
    return json(
      resultBody(order, order.id !== id),
      order.id === id ? 201 : 200,
    );
  }
  if (path === "/api/orders" && method === "GET") {
    requireValue(!!actor.userId, "Đăng nhập để xem đơn.", 401);
    return json({
      orders: (
        await all(
          db,
          "SELECT * FROM orders WHERE owner_id=? ORDER BY created_at DESC LIMIT 50",
          actor.userId,
        )
      ).map(orderView),
    });
  }
  const orderMatch = path.match(/^\/api\/orders\/([a-zA-Z0-9-]{1,64})$/);
  if (orderMatch && method === "GET") {
    requireValue(!!actor.userId, "Đăng nhập để xem đơn.", 401);
    const order = await first(
      db,
      "SELECT * FROM orders WHERE id=?",
      orderMatch[1],
    );
    requireValue(
      order && (order.owner_id === actor.userId || actor.admin),
      "Không tìm thấy đơn hàng.",
      404,
    );
    return json({ order: orderView(order) });
  }
  if (path === "/api/admin/orders" && method === "GET") {
    const u = new URL(req.url);
    const status = u.searchParams.get("status");
    if (status) requireValue(status in transitions, "Trạng thái không hợp lệ.");
    const offset = Number(u.searchParams.get("offset") ?? 0);
    integer(offset, 0, 1000000);
    const rows = status
      ? await all(
          db,
          "SELECT * FROM orders WHERE status=? ORDER BY created_at DESC LIMIT 50 OFFSET ?",
          status,
          offset,
        )
      : await all(
          db,
          "SELECT * FROM orders ORDER BY created_at DESC LIMIT 50 OFFSET ?",
          offset,
        );
    return json({
      orders: rows.map(orderView),
      nextOffset: rows.length === 50 ? offset + 50 : null,
    });
  }
  const statusMatch = path.match(
    /^\/api\/admin\/orders\/([a-zA-Z0-9-]{1,64})\/status$/,
  );
  if (statusMatch && method === "PATCH") {
    const body = await readJson(req),
      version = integer(body.version, 1, 2147483647);
    const order = await first(
      db,
      "SELECT * FROM orders WHERE id=?",
      statusMatch[1],
    );
    requireValue(order, "Không tìm thấy đơn.", 404);
    requireValue(
      transitions[order.status]?.includes(body.status),
      "Không thể chuyển trạng thái đơn theo cách này.",
      409,
    );
    const date = now(),
      eventId = crypto.randomUUID();
    const results = await db.batch([
      db
        .prepare(
          "UPDATE orders SET status=?,version=version+1,updated_at=?,last_event_id=? WHERE id=? AND version=?",
        )
        .bind(body.status, date, eventId, order.id, version),
      db
        .prepare(
          "INSERT INTO order_events (id,order_id,actor_id,from_status,to_status,created_at) SELECT ?,id,?,?,?,? FROM orders WHERE id=? AND last_event_id=?",
        )
        .bind(
          eventId,
          actor.userId,
          order.status,
          body.status,
          date,
          order.id,
          eventId,
        ),
    ]);
    requireValue(
      results[0].meta.changes === 1,
      "Đơn vừa thay đổi. Vui lòng tải lại.",
      409,
    );
    return json({
      order: orderView(
        await first(db, "SELECT * FROM orders WHERE id=?", order.id),
      ),
    });
  }
  const eventsMatch = path.match(
    /^\/api\/admin\/orders\/([a-zA-Z0-9-]{1,64})\/events$/,
  );
  if (eventsMatch && method === "GET")
    return json({
      events: await all(
        db,
        "SELECT from_status,to_status,created_at FROM order_events WHERE order_id=? ORDER BY created_at,id",
        eventsMatch[1],
      ),
    });
  throw new ApiError(404, "Không tìm thấy API.", "not_found");
}
export function secure(response, isApi = false) {
  const h = new Headers(response.headers);
  h.set("x-content-type-options", "nosniff");
  h.set("referrer-policy", "same-origin");
  h.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  h.set(
    "content-security-policy",
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https: data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'; object-src 'none'",
  );
  if (isApi) h.set("cache-control", "no-store");
  return new Response(response.body, { status: response.status, headers: h });
}
export async function handleRequest(request, env, assets) {
  try {
    const url = new URL(request.url),
      path = url.pathname;
    let response;
    const adminResource = [
      "/admin",
      "/admin/",
      "/admin.html",
      "/admin.js",
    ].includes(path);
    const preview =
      (path === "/" || path === "/index.html") &&
      url.searchParams.get("preview") === "1";
    if (adminResource || preview) {
      const actor = await identity(request, env);
      if (!actor.admin) {
        const html =
          '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AROFINE — Truy cập riêng</title><link rel="stylesheet" href="/styles.css"><body><main class="access-gate shell"><img src="/assets/arofine-wordmark.webp" alt="AROFINE" width="220"><p class="eyebrow">KHU VỰC RIÊNG CỦA CHỦ QUÁN</p><h1>Trang dành riêng cho quản trị viên</h1><p>Tài khoản khách không có quyền xem hoặc chỉnh sửa nội dung quản trị.</p><a class="button primary" href="/admin/login" target="_top">Đăng nhập bằng tài khoản chủ website</a><a class="text-link" href="/">Về trang bán hàng</a></main></body></html>';
        return secure(
          new Response(request.method === "HEAD" ? null : html, {
            status: actor.userId ? 403 : 401,
            headers: {
              "content-type": "text/html; charset=utf-8",
              "cache-control": "no-store",
              "x-robots-tag": "noindex, nofollow",
            },
          }),
          true,
        );
      }
    }
    if (path.startsWith("/api/")) response = await api(request, env);
    else if (
      /^\/media\/[a-f0-9-]{36}$/.test(path) &&
      ["GET", "HEAD"].includes(request.method)
    ) {
      const meta = env.DB
        ? await first(
            env.DB,
            "SELECT object_key,mime FROM media WHERE id=?",
            path.slice(7),
          )
        : null;
      const object =
        meta && env.MEDIA ? await env.MEDIA.get(meta.object_key) : null;
      response = object
        ? new Response(request.method === "HEAD" ? null : object.body, {
            headers: {
              "content-type": meta.mime,
              "content-disposition": "inline",
              "cache-control": "public, max-age=31536000, immutable",
            },
          })
        : new Response("Không tìm thấy ảnh.", { status: 404 });
    } else if (request.method !== "GET" && request.method !== "HEAD")
      response = json({ error: "Phương thức không hợp lệ." }, 405);
    else {
      const key =
        path === "/"
          ? "/index.html"
          : ["/admin", "/admin/"].includes(path)
            ? "/admin.html"
            : path;
      const asset = assets[key];
      if (!asset)
        response = new Response("Không tìm thấy trang.", { status: 404 });
      else {
        let data = Uint8Array.from(atob(asset.data), (c) => c.charCodeAt(0));
        if (key === "/index.html") {
          const s = await contentState(env.DB);
          data = new TextEncoder().encode(
            renderContentHtml(
              new TextDecoder().decode(data),
              preview ? s.draft : s.published,
              { preview },
            ),
          );
        }
        response = new Response(request.method === "HEAD" ? null : data, {
          headers: {
            "content-type": asset.type,
            "cache-control":
              key === "/index.html" || adminResource ? "no-store" : "no-cache",
            ...(adminResource || preview
              ? { "x-robots-tag": "noindex, nofollow" }
              : {}),
          },
        });
      }
    }
    return secure(response, path.startsWith("/api/"));
  } catch (e) {
    if (e instanceof ApiError)
      return secure(json({ error: e.message, code: e.code }, e.status), true);
    console.error("AROFINE request failed:", e.name);
    return secure(
      json(
        {
          error: "Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.",
          code: "server_error",
        },
        500,
      ),
      true,
    );
  }
}
