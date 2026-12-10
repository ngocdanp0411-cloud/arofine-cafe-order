import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../scripts/local-db.mjs";
import { handleRequest } from "../server/index.mjs";
async function setup(t) {
  const DB = createDatabase();
  t.after(() => DB.close());
  const env = {
    DB,
    ADMIN_EMAILS: "owner@arofine.test",
    AROFINE_SERVICE_KEY: "test-service-key",
  };
  async function call(
    path,
    { method = "GET", body, who = "owner", headers = {}, ...opts } = {},
  ) {
    const h = {
      "content-type": "application/json",
      "x-arofine-client": "1",
      origin: "https://arofine.test",
      ...headers,
    };
    if (who) {
      h["oai-authenticated-user-id"] = who;
      h["oai-authenticated-user-email"] =
        who === "owner" ? "owner@arofine.test" : who + "@arofine.test";
    }
    const req = new Request("https://arofine.test" + path, {
      method,
      headers: h,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...opts,
    });
    const response = await handleRequest(req, env, {});
    return {
      status: response.status,
      data: await response.json(),
      headers: response.headers,
    };
  }
  await call("/api/admin/bootstrap", { method: "POST", body: {} });
  return { DB, env, call };
}
const order = (extra = {}) => ({
  customerName: "Khách kiểm thử",
  phone: "0900000000",
  address: "",
  fulfillment: "pickup",
  note: "Không giao — dữ liệu kiểm thử",
  items: [
    {
      productId: "coffee",
      size: "M",
      sugar: "less",
      quantity: 2,
      productVersion: 1,
    },
  ],
  ...extra,
});
const create = (
  call,
  body = order(),
  key = crypto.randomUUID(),
  who = "customer",
) =>
  call("/api/orders", {
    method: "POST",
    body,
    who,
    headers: { "idempotency-key": key },
  });
test("menu persists and inactive products are hidden", async (t) => {
  const { call } = await setup(t);
  const menu = await call("/api/menu");
  assert.equal(menu.data.products.length, 3);
  const p = menu.data.products[0];
  assert.equal(
    (
      await call("/api/admin/products/" + p.id, {
        method: "PATCH",
        body: { ...p, active: false },
      })
    ).status,
    200,
  );
  assert.equal((await call("/api/menu")).data.products.length, 2);
});
test("admin requires identity and explicit allowlist", async (t) => {
  const { call } = await setup(t);
  assert.equal((await call("/api/admin/orders", { who: null })).status, 401);
  assert.equal(
    (await call("/api/admin/orders", { who: "customer" })).status,
    403,
  );
  assert.equal(
    (
      await call("/api/admin/orders", {
        who: null,
        headers: { "x-arofine-service-key": "wrong" },
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await call("/api/admin/orders", {
        who: null,
        headers: { "x-arofine-service-key": "test-service-key" },
      })
    ).status,
    200,
  );
});
test("server ignores client prices and totals, uses menu snapshot", async (t) => {
  const { call } = await setup(t);
  const body = order({ total: 1 });
  body.items[0].price = 1;
  const r = await create(call, body);
  assert.equal(r.status, 201);
  assert.equal(r.data.order.total, 90000);
  assert.equal(r.data.order.items[0].unitPrice, 45000);
  assert.equal(r.data.order.isDemo, true);
  assert.equal(r.data.order.status, "pending");
});
test("idempotent retry returns one order and one creation event", async (t) => {
  const { call, DB } = await setup(t);
  const key = crypto.randomUUID();
  const a = await create(call, order(), key),
    b = await create(call, order(), key);
  assert.equal(a.status, 201);
  assert.equal(b.status, 200);
  assert.equal(a.data.order.id, b.data.order.id);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM orders").first()).n,
    1,
  );
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM order_events").first()).n,
    1,
  );
});
test("idempotency key cannot be reused with another payload", async (t) => {
  const { call } = await setup(t);
  const key = crypto.randomUUID();
  await create(call, order(), key);
  assert.equal((await create(call, order({ note: "Khác" }), key)).status, 409);
});
test("one customer cannot retrieve another customer order", async (t) => {
  const { call } = await setup(t);
  const o = (await create(call)).data.order;
  assert.equal(
    (await call("/api/orders/" + o.id, { who: "other" })).status,
    404,
  );
  assert.equal(
    (await call("/api/orders", { who: "other" })).data.orders.length,
    0,
  );
  assert.equal(
    (await call("/api/orders/" + o.id, { who: "customer" })).status,
    200,
  );
  assert.equal((await call("/api/orders/" + o.id)).status, 200);
});
test("invalid quantities, phone, size, sugar and product ids fail", async (t) => {
  const { call } = await setup(t);
  for (const change of [
    { quantity: 0 },
    { quantity: -1 },
    { quantity: 21 },
    { quantity: 1.5 },
    { size: "XL" },
    { sugar: "x" },
    { productId: "coffee' OR 1=1" },
  ]) {
    const b = order();
    b.items[0] = { ...b.items[0], ...change };
    assert.equal((await create(call, b)).status, 422);
  }
  assert.equal((await create(call, order({ phone: "abc" }))).status, 422);
  assert.equal((await create(call, order({ items: [] }))).status, 422);
});
test("delivery is refused until shop enables it", async (t) => {
  const { call } = await setup(t);
  assert.equal(
    (
      await create(
        call,
        order({ fulfillment: "delivery", address: "Địa chỉ thử" }),
      )
    ).status,
    409,
  );
});
test("changed price invalidates quoted menu version", async (t) => {
  const { call } = await setup(t);
  const p = (await call("/api/admin/products")).data.products[0];
  await call("/api/admin/products/" + p.id, {
    method: "PATCH",
    body: { ...p, priceM: 99000 },
  });
  assert.equal((await create(call)).status, 409);
});
test("price changes between read and insert cannot save stale price", async (t) => {
  const { call, DB } = await setup(t);
  const original = DB.batch;
  DB.batch = async (statements) => {
    DB.batch = original;
    await DB.prepare("UPDATE products SET price_m=99000,version=2 WHERE id=?")
      .bind("coffee")
      .run();
    return original(statements);
  };
  assert.equal((await create(call)).status, 409);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM orders").first()).n,
    0,
  );
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM order_events").first()).n,
    0,
  );
});
test("status version conflict cannot append a phantom event", async (t) => {
  const { call, DB } = await setup(t);
  const o = (await create(call)).data.order;
  assert.equal(
    (
      await call("/api/admin/orders/" + o.id + "/status", {
        method: "PATCH",
        body: { status: "confirmed", version: 1 },
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call("/api/admin/orders/" + o.id + "/status", {
        method: "PATCH",
        body: { status: "cancelled", version: 1 },
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await DB.prepare(
        "SELECT COUNT(*) AS n FROM order_events WHERE order_id=?",
      )
        .bind(o.id)
        .first()
    ).n,
    2,
  );
  assert.equal(
    (await call("/api/orders/" + o.id)).data.order.status,
    "confirmed",
  );
});
test("completed orders cannot be reopened or cancelled", async (t) => {
  const { call } = await setup(t);
  let o = (await create(call)).data.order;
  for (const status of ["confirmed", "preparing", "ready", "completed"]) {
    const r = await call("/api/admin/orders/" + o.id + "/status", {
      method: "PATCH",
      body: { status, version: o.version },
    });
    assert.equal(r.status, 200);
    o = r.data.order;
  }
  assert.equal(
    (
      await call("/api/admin/orders/" + o.id + "/status", {
        method: "PATCH",
        body: { status: "cancelled", version: o.version },
      })
    ).status,
    409,
  );
});
test("product edits use optimistic concurrency and bootstrap does not overwrite edits", async (t) => {
  const { call } = await setup(t);
  const p = (await call("/api/admin/products")).data.products[0];
  const updated = await call("/api/admin/products/" + p.id, {
    method: "PATCH",
    body: { ...p, name: "Tên đã sửa" },
  });
  assert.equal(updated.status, 200);
  assert.equal(
    (await call("/api/admin/products/" + p.id, { method: "PATCH", body: p }))
      .status,
    409,
  );
  await call("/api/admin/bootstrap", { method: "POST", body: {} });
  assert.equal(
    (await call("/api/admin/products")).data.products[0].name,
    "Tên đã sửa",
  );
});
test("CSRF, content type and request body limits enforced", async (t) => {
  const { call } = await setup(t);
  assert.equal(
    (
      await call("/api/admin/bootstrap", {
        method: "POST",
        body: {},
        headers: { origin: "https://evil.test" },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call("/api/admin/bootstrap", {
        method: "POST",
        body: {},
        headers: { "x-arofine-client": "" },
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call("/api/admin/bootstrap", {
        method: "POST",
        body: {},
        headers: { "content-type": "text/plain" },
      })
    ).status,
    415,
  );
  assert.equal(
    (
      await call("/api/admin/bootstrap", {
        method: "POST",
        body: { large: "x".repeat(33000) },
      })
    ).status,
    413,
  );
});
test("rate limit blocks excessive new orders, retries are not counted", async (t) => {
  const { call } = await setup(t);
  const key = crypto.randomUUID();
  await create(call, order(), key);
  for (let i = 0; i < 12; i++)
    assert.equal((await create(call, order(), key)).status, 200);
  for (let i = 0; i < 9; i++) assert.equal((await create(call)).status, 201);
  assert.equal((await create(call)).status, 429);
});
test("live mode cannot be enabled with only sample menu", async (t) => {
  const { call } = await setup(t);
  const s = (await call("/api/admin/settings")).data.settings;
  assert.equal(
    (
      await call("/api/admin/settings", {
        method: "PATCH",
        body: {
          ...s,
          demo_mode: false,
          pickup_address: "Địa chỉ kiểm thử",
          shop_phone: "0900000000",
        },
      })
    ).status,
    422,
  );
});
test("live menu filters demo products and shipping is priced on server", async (t) => {
  const { call } = await setup(t);
  const p = (await call("/api/admin/products")).data.products[0];
  await call("/api/admin/products/" + p.id, {
    method: "PATCH",
    body: { ...p, isDemo: false },
  });
  const s = (await call("/api/admin/settings")).data.settings;
  assert.equal(
    (
      await call("/api/admin/settings", {
        method: "PATCH",
        body: {
          ...s,
          demo_mode: false,
          pickup_address: "Địa chỉ kiểm thử",
          shop_phone: "0900000000",
          delivery_enabled: true,
          delivery_fee_vnd: 20000,
        },
      })
    ).status,
    200,
  );
  assert.equal((await call("/api/menu")).data.products.length, 1);
  const b = order({
    fulfillment: "delivery",
    address: "Địa chỉ giao kiểm thử",
    shippingFee: 0,
  });
  b.items[0].productVersion = 2;
  const result = await create(call, b);
  assert.equal(result.status, 201);
  assert.equal(result.data.order.shippingFee, 20000);
  assert.equal(result.data.order.total, 110000);
  assert.equal(result.data.order.isDemo, false);
});
test("API errors omit contact data and disable caching", async (t) => {
  const { call } = await setup(t);
  const r = await call("/api/admin/orders", { who: "customer" });
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.ok(!JSON.stringify(r.data).includes("phone"));
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
});
test("simultaneous duplicate requests create one order", async (t) => {
  const { call, DB } = await setup(t);
  const key = crypto.randomUUID();
  const results = await Promise.all([
    create(call, order(), key),
    create(call, order(), key),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
  assert.equal(results[0].data.order.id, results[1].data.order.id);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM orders").first()).n,
    1,
  );
});

async function configureMessenger(call, patch = {}) {
  const settings = (await call("/api/admin/settings")).data.settings;
  const response = await call("/api/admin/settings", {
    method: "PATCH",
    body: {
      ...settings,
      messenger_url: "https://m.me/arofine.fixture",
      ...patch,
    },
  });
  assert.equal(response.status, 200);
}
async function addExtras(call) {
  const p = (await call("/api/admin/products")).data.products.find(
    (p) => p.id === "coffee",
  );
  const saved = await call("/api/admin/products/coffee", {
    method: "PATCH",
    body: {
      ...p,
      extras: [
        { id: "strong", name: "Thêm cà phê", group: "strength", price: 8000 },
        { id: "cream", name: "Kem sữa", group: "topping", price: 9000 },
      ],
    },
  });
  assert.equal(saved.status, 200);
  return saved.data.product;
}
test("checkout preview prices extras on server without creating an order or requiring account", async (t) => {
  const { call, DB } = await setup(t);
  const p = await addExtras(call);
  const body = order();
  body.items[0] = {
    ...body.items[0],
    productVersion: p.version,
    extras: ["cream", "strong"],
    price: 1,
  };
  const r = await call("/api/checkout/preview", {
    method: "POST",
    body,
    who: null,
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.preview.total, 124000);
  assert.equal(r.data.preview.items[0].unitPrice, 62000);
  assert.equal(r.data.handoffReady, false);
  assert.match(r.data.message, /ĐƠN THỬ/);
  assert.match(r.data.message, /Kem sữa/);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM orders").first()).n,
    0,
  );
});
test("unknown, duplicated and removed extras cannot be purchased", async (t) => {
  const { call } = await setup(t);
  const p = await addExtras(call);
  for (const extras of [["fake"], ["cream", "cream"], [{}]]) {
    const b = order();
    b.items[0] = { ...b.items[0], productVersion: p.version, extras };
    assert.ok([409, 422].includes((await create(call, b)).status));
  }
  const b = order();
  b.items[0] = { ...b.items[0], productVersion: p.version, extras: ["cream"] };
  await call("/api/admin/products/coffee", {
    method: "PATCH",
    body: { ...p, extras: [] },
  });
  assert.equal((await create(call, b)).status, 409);
});
test("Messenger URLs are restricted to actual Messenger destinations", async (t) => {
  const { call } = await setup(t);
  const settings = (await call("/api/admin/settings")).data.settings;
  for (const messenger_url of [
    "javascript:alert(1)",
    "https://m.me.attacker.test/name",
    "https://m.me/user?redirect=evil",
    "https://user:secret@m.me/page",
    "https://facebook.com/anypage",
    "https://m.me/page#other",
  ])
    assert.equal(
      (
        await call("/api/admin/settings", {
          method: "PATCH",
          body: { ...settings, messenger_url },
        })
      ).status,
      422,
    );
  await configureMessenger(call);
  assert.equal(
    (await call("/api/menu")).data.settings.messenger_url,
    "https://m.me/arofine.fixture",
  );
});
test("Messenger handoff saves an idempotent draft with extra price snapshots, not a sent order", async (t) => {
  const { call, DB } = await setup(t);
  await configureMessenger(call);
  const p = await addExtras(call);
  const b = order({ channel: "messenger", requestedTime: "15:00 hôm nay" });
  b.items[0] = { ...b.items[0], productVersion: p.version, extras: ["strong"] };
  const key = crypto.randomUUID();
  const a = await create(call, b, key),
    retry = await create(call, b, key);
  assert.equal(a.status, 201);
  assert.equal(retry.status, 200);
  assert.equal(a.data.order.id, retry.data.order.id);
  assert.equal(a.data.order.status, "draft");
  assert.equal(a.data.order.total, 106000);
  assert.equal(a.data.order.requestedTime, "15:00 hôm nay");
  assert.equal(a.data.order.channel, "messenger");
  assert.equal(a.data.messengerUrl, "https://m.me/arofine.fixture");
  assert.match(a.data.message, new RegExp(a.data.order.code));
  assert.match(a.data.message, /chưa phải xác nhận đơn/);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM orders").first()).n,
    1,
  );
  await call("/api/admin/products/coffee", {
    method: "PATCH",
    body: { ...p, extras: [] },
  });
  const saved = (await call("/api/orders/" + a.data.order.id)).data.order;
  assert.equal(saved.items[0].extras[0].price, 8000);
  assert.equal(saved.total, 106000);
  assert.equal(
    (
      await call("/api/admin/orders/" + saved.id + "/status", {
        method: "PATCH",
        body: { status: "completed", version: saved.version },
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await call("/api/admin/orders/" + saved.id + "/status", {
        method: "PATCH",
        body: { status: "confirmed", version: saved.version },
      })
    ).status,
    200,
  );
});
test("missing Messenger leaves preview available but cannot create a handoff draft", async (t) => {
  const { call, DB } = await setup(t);
  const b = order({ channel: "messenger" });
  assert.equal((await create(call, b)).status, 409);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM orders").first()).n,
    0,
  );
});
test("bank transfer is an unpaid preference, only offered with complete bank settings", async (t) => {
  const { call } = await setup(t);
  const b = order({ channel: "messenger", paymentMethod: "bank_transfer" });
  assert.equal(
    (await call("/api/checkout/preview", { method: "POST", body: b })).status,
    409,
  );
  const settings = (await call("/api/admin/settings")).data.settings;
  assert.equal(
    (
      await call("/api/admin/settings", {
        method: "PATCH",
        body: { ...settings, bank_name: "Ngân hàng fixture" },
      })
    ).status,
    422,
  );
  await configureMessenger(call, {
    bank_name: "Ngân hàng fixture",
    bank_account: "123456789",
    bank_holder: "AROFINE FIXTURE",
  });
  const r = await create(call, b);
  assert.equal(r.status, 201);
  assert.equal(r.data.order.paymentMethod, "bank_transfer");
  assert.equal(r.data.order.status, "draft");
  assert.match(r.data.message, /chưa xác nhận thanh toán/);
  assert.equal("paid" in r.data.order, false);
});
test("Messenger settings changing between pricing and insert reject the stale handoff", async (t) => {
  const { call, DB } = await setup(t);
  await configureMessenger(call);
  const batch = DB.batch;
  DB.batch = async (statements) => {
    DB.batch = batch;
    await DB.prepare("UPDATE settings SET value=? WHERE key=?")
      .bind(JSON.stringify("https://m.me/new.fixture"), "messenger_url")
      .run();
    return batch(statements);
  };
  assert.equal(
    (await create(call, order({ channel: "messenger" }))).status,
    409,
  );
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM orders").first()).n,
    0,
  );
});
