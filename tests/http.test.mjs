import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { defaultContent } from "../src/content-schema.js";
async function start(dbPath, localAuth) {
  const child = spawn(process.execPath, ["scripts/dev-server.mjs"], {
    env: {
      ...process.env,
      PORT: "0",
      DEV_HOST: "127.0.0.1",
      LOCAL_DB_PATH: dbPath,
      LOCAL_MEDIA_PATH: path.join(path.dirname(dbPath), "media"),
      LOCAL_DEV_AUTH: localAuth ? "1" : "0",
      ADMIN_EMAILS: "owner@arofine.test",
      AROFINE_SERVICE_KEY: "http-fixture-key",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  const base = await new Promise((resolve, reject) => {
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/http:\/\/localhost:(\d+)/);
      if (match) resolve("http://127.0.0.1:" + match[1]);
    });
    child.on("exit", (code) => reject(Error("Server exited " + code)));
    child.on("error", reject);
  });
  return {
    base,
    stop: async () => {
      child.kill("SIGTERM");
      await once(child, "exit");
    },
  };
}
test("HTTP flow persists across restart and rejects forged identity headers", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "arofine-http-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const db = path.join(dir, "test.sqlite");
  let server = await start(db, true);
  t.after(async () => {
    if (server) await server.stop();
  });
  const call = async (p, method = "GET", body, headers = {}) => {
    const r = await fetch(server.base + p, {
      method,
      headers: {
        "content-type": "application/json",
        "x-arofine-client": "1",
        origin: server.base,
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: r.status, data: await r.json() };
  };
  assert.equal((await call("/api/admin/bootstrap", "POST", {})).status, 200);
  const menu = await call("/api/menu");
  assert.equal(menu.data.products.length, 3);
  const p = menu.data.products[0];
  const body = {
    customerName: "Kiểm thử HTTP",
    phone: "0900000000",
    address: "",
    fulfillment: "pickup",
    note: "Không giao — đơn kiểm thử",
    items: [
      {
        productId: p.id,
        size: "M",
        sugar: "regular",
        quantity: 1,
        productVersion: p.version,
      },
    ],
  };
  const created = await call("/api/orders", "POST", body, {
    "idempotency-key": crypto.randomUUID(),
  });
  assert.equal(created.status, 201);
  const id = created.data.order.id;
  const savedContent = await call("/api/admin/content", "PATCH", {
    version: 0,
    content: {
      ...defaultContent,
      hero_title_1: "Nội dung giữ sau khởi động lại",
    },
  });
  assert.equal(savedContent.status, 200);
  assert.equal(
    (
      await call("/api/admin/content/publish", "POST", {
        version: savedContent.data.version,
      })
    ).status,
    200,
  );
  const imageBytes = await readFile("assets/arofine-mascot.webp");
  const file = new FormData();
  file.append(
    "file",
    new Blob([imageBytes], { type: "image/webp" }),
    "mascot.webp",
  );
  const uploaded = await fetch(server.base + "/api/admin/media", {
    method: "POST",
    headers: { "x-arofine-client": "1", origin: server.base },
    body: file,
  });
  assert.equal(uploaded.status, 201);
  const image = (await uploaded.json()).image;
  await server.stop();
  server = null;
  server = await start(db, true);
  assert.equal((await call("/api/orders/" + id)).data.order.total, p.priceM);
  const home = await fetch(server.base + "/");
  assert.equal(home.status, 200);
  assert.ok((await home.text()).includes("Nội dung giữ sau khởi động lại"));
  const restoredImage = await fetch(server.base + image.url);
  assert.equal(restoredImage.status, 200);
  assert.deepEqual(Buffer.from(await restoredImage.arrayBuffer()), imageBytes);
  await server.stop();
  server = null;
  server = await start(db, false);
  assert.equal(
    (
      await call("/api/admin/orders", "GET", undefined, {
        "oai-authenticated-user-id": "forged",
        "oai-authenticated-user-email": "owner@arofine.test",
      })
    ).status,
    401,
  );
  for (const path of [
    "/admin",
    "/admin/",
    "/admin.html",
    "/admin.js",
    "/?preview=1",
  ]) {
    const denied = await fetch(server.base + path, {
      headers: {
        "oai-authenticated-user-id": "forged",
        "oai-authenticated-user-email": "owner@arofine.test",
      },
    });
    assert.equal(denied.status, 401, path);
    assert.ok(!(await denied.text()).includes("content-form"));
  }
  assert.equal(
    (
      await call("/api/admin/orders", "GET", undefined, {
        "x-arofine-service-key": "http-fixture-key",
      })
    ).data.orders[0].id,
    id,
  );
});
