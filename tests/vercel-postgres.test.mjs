import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { postgresAdapter, postgresParameters } from "../server/postgres.mjs";
import { createVercelHandler } from "../server/vercel.mjs";
import { digest } from "../server/auth.mjs";
import { createDatabaseGateway } from "../server/database-gateway.mjs";
import { createGatewayDatabase } from "../server/gateway-client.mjs";
import { seedPostgres } from "../scripts/seed-postgres.mjs";

function client(pg) {
  return {
    async unsafe(sql, args) { const result = await pg.query(sql, args); const rows = result.rows; rows.count = result.affectedRows ?? rows.length; return rows; },
    begin: (callback) => pg.transaction((transaction) => callback(client(transaction))),
    end: () => pg.close(),
  };
}
test("Postgres translation preserves literals and comments", () => {
  assert.equal(postgresParameters("SELECT '?' AS s, ? AS a, 'it''s?' AS b -- ?\n, ? /* ? */"), "SELECT '?' AS s, $1 AS a, 'it''s?' AS b -- ?\n, $2 /* ? */");
});

test("Vercel through authenticated Postgres HTTPS transport: owner auth, ordering, bytea, isolation and revocation", async (t) => {
  const pg = new PGlite(); t.after(() => pg.close());
  await pg.exec("CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE arofine_runtime;");
  await pg.exec(await readFile("db/postgres-schema.sql", "utf8"));
  await pg.exec("SET ROLE anon");
  await assert.rejects(pg.query("SELECT * FROM arofine.admin_accounts"), /permission denied/);
  await pg.exec("RESET ROLE; SET ROLE arofine_runtime; SET search_path TO arofine;");
  const token = "7".repeat(64);
  const gateway = createDatabaseGateway({ client: client(pg), expectedHash: digest(token) });
  const db = createGatewayDatabase("https://database.test/transport", token, (url, options) => gateway(new Request(url, options)));
  assert.equal((await gateway(new Request("https://database.test/transport", { method: "POST" }))).status, 401);
  const denied = await gateway(new Request("https://database.test/transport", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ transaction: false, statements: [{ sql: "DROP TABLE products", args: [] }] }) }));
  assert.equal(denied.status, 400);
  const catalog = JSON.parse(await readFile("data/deployment-catalog.json", "utf8"));
  await seedPostgres(db, catalog, (id) => readFile("data/deployment-media/" + id));
  await assert.rejects(seedPostgres(db, catalog, () => null), /nonempty/);
  const env = { AROFINE_SESSION_SECRET: "test-session-secret-".repeat(3), AROFINE_SETUP_TOKEN_SHA256: digest("test-activation-key") };
  const sourceNames = ["index.html", "admin.html", "admin.js", "auth.html", "auth.css", "auth.js"];
  const map = Object.fromEntries(await Promise.all(sourceNames.map(async (name) => ["/" + name, { data: (await readFile("src/" + name)).toString("base64"), type: name.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript" }])));
  const serve = createVercelHandler({ db, env, getAssets: async () => map });
  function browser() {
    const jar = new Map();
    return async (path, method = "GET", body, extra = {}) => {
      const headers = { origin: "https://arofine.test", "content-type": "application/json", "x-arofine-client": "1", cookie: [...jar].map(([k,v]) => k + "=" + v).join("; "), ...extra };
      const response = await serve(new Request("https://arofine.test" + path, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }));
      for (const cookie of response.headers.getSetCookie()) { const [pair] = cookie.split(";"); const i = pair.indexOf("="); jar.set(pair.slice(0,i), pair.slice(i+1)); }
      const text = await response.text();
      return { status: response.status, headers: response.headers, data: response.headers.get("content-type")?.includes("application/json") ? JSON.parse(text) : text };
    };
  }
  const owner = browser(), customer = browser(), other = browser();
  assert.equal((await customer("/admin")).status, 303);
  assert.equal((await customer("/admin/login")).status, 200);
  assert.equal((await customer("/admin.js")).status, 403);
  assert.equal((await customer("/api/admin/content", "GET", null, { "oai-authenticated-user-id": "owner", "oai-authenticated-user-email": "owner@example.com", "x-arofine-service-key": "forged" })).status, 403);
  assert.equal((await owner("/api/auth/setup", "POST", { password: "a-strong-test-password", setupToken: "wrong" })).status, 403);
  assert.equal((await owner("/api/auth/setup", "POST", { password: "a-strong-test-password", setupToken: "test-activation-key" }, { origin: "https://evil.test" })).status, 403);
  const activated = await owner("/api/auth/setup", "POST", { password: "a-strong-test-password", setupToken: "test-activation-key" });
  assert.equal(activated.status, 200);
  assert.match(activated.headers.getSetCookie()[0], /Secure; HttpOnly; SameSite=Lax/);
  assert.equal((await owner("/api/auth/setup", "POST", { password: "a-strong-test-password", setupToken: "test-activation-key" })).status, 409);
  assert.equal((await owner("/admin")).status, 200);
  assert.equal((await owner("/api/session")).data.isAdmin, true);
  assert.equal((await customer("/api/session")).data.isAdmin, false);
  assert.equal((await customer("/")).status, 200);
  const menu = await customer("/api/menu");
  assert.equal(menu.status, 200);
  const p = menu.data.products[0];
  const order = { customerName: "Khách kiểm thử", phone: "0900000000", address: "", fulfillment: "pickup", note: "Không giao — đơn kiểm thử", channel: "messenger", items: [{ productId: p.id, size: p.availableSizes[0], sugar: "less", quantity: 1, productVersion: p.version }] };
  const key = crypto.randomUUID();
  const created = await customer("/api/orders", "POST", order, { "idempotency-key": key });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.order.status, "draft");
  assert.equal((await customer("/api/orders", "POST", order, { "idempotency-key": key })).data.order.id, created.data.order.id);
  assert.equal((await other("/api/orders/" + created.data.order.id)).status, 404);
  assert.equal((await owner("/api/admin/orders")).status, 200);
  const media = catalog.media[0];
  const image = await serve(new Request("https://arofine.test/media/" + media.id));
  assert.equal(image.status, 200); assert.equal((await image.arrayBuffer()).byteLength, media.size);
  const secondSession = browser();
  assert.equal((await secondSession("/api/auth/login", "POST", { password: "a-strong-test-password" })).status, 200);
  assert.equal((await owner("/api/auth/password", "POST", { password: "a-strong-test-password", newPassword: "a-new-strong-test-password" })).status, 200);
  assert.equal((await secondSession("/api/session")).data.isAdmin, false);
  assert.equal((await owner("/api/session")).data.isAdmin, true);
  assert.equal((await other("/api/auth/login", "POST", { password: "a-strong-test-password" })).status, 401);
  assert.equal((await owner("/api/auth/logout", "POST", {})).status, 200);
  assert.equal((await owner("/api/session")).data.isAdmin, false);
  const intruder = browser();
  for (let n = 0; n < 6; n++) await intruder("/api/auth/login", "POST", { password: "wrong-password" });
  assert.equal((await intruder("/api/auth/login", "POST", { password: "wrong-password" })).status, 429);
  await assert.rejects(db.batch([
    db.prepare("INSERT INTO settings (key,value) VALUES ('rollback-check','true')"),
    db.prepare("INSERT INTO settings (key,value) VALUES ('rollback-check','false')"),
  ]));
  assert.equal(await db.prepare("SELECT * FROM settings WHERE key='rollback-check'").first(), null);
});
