import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createDatabase } from "../scripts/local-db.mjs";
import { handleRequest } from "../server/index.mjs";
import { defaultContent } from "../src/content-schema.js";
const home = await readFile("src/index.html", "utf8");
const admin = await readFile("src/admin.html", "utf8");
const script = await readFile("src/admin.js", "utf8");
const validImage = await readFile("assets/arofine-mascot.webp");
const assets = Object.fromEntries(
  [
    ["/index.html", home, "text/html"],
    ["/admin.html", admin, "text/html"],
    ["/admin.js", script, "text/javascript"],
  ].map(([path, text, type]) => [
    path,
    { data: Buffer.from(text).toString("base64"), type },
  ]),
);
function setup(t) {
  const DB = createDatabase();
  t.after(() => DB.close());
  const objects = new Map();
  const MEDIA = {
    async put(key, bytes) {
      objects.set(key, new Uint8Array(bytes));
    },
    async get(key) {
      const body = objects.get(key);
      return body ? { body } : null;
    },
    async delete(key) {
      objects.delete(key);
    },
  };
  const env = {
    DB,
    MEDIA,
    ADMIN_EMAILS: "owner@arofine.test",
    AROFINE_SERVICE_KEY: "fixture-key",
  };
  async function call(
    path,
    { method = "GET", body, who = "owner", headers = {} } = {},
  ) {
    const h = {
      "x-arofine-client": "1",
      origin: "https://arofine.test",
      ...headers,
    };
    if (!(body instanceof FormData)) h["content-type"] = "application/json";
    if (who) {
      h["oai-authenticated-user-id"] = who;
      h["oai-authenticated-user-email"] =
        who === "owner" ? "owner@arofine.test" : who + "@arofine.test";
    }
    const req = new Request("https://arofine.test" + path, {
      method,
      headers: h,
      ...(body === undefined
        ? {}
        : { body: body instanceof FormData ? body : JSON.stringify(body) }),
    });
    const response = await handleRequest(req, env, assets);
    const type = response.headers.get("content-type") ?? "";
    return {
      status: response.status,
      headers: response.headers,
      data: type.includes("application/json")
        ? await response.json()
        : await response.text(),
    };
  }
  return { DB, env, call, objects };
}
const form = (
  bytes = validImage,
  type = "image/webp",
  name = "mascot.webp",
) => {
  const f = new FormData();
  f.append("file", new Blob([bytes], { type }), name);
  return f;
};
test("customers cannot receive admin HTML, script, preview, draft or media library", async (t) => {
  const { call } = setup(t);
  for (const path of [
    "/admin",
    "/admin/",
    "/admin.html",
    "/admin.js",
    "/?preview=1",
    "/index.html?preview=1",
    "/api/admin/content",
    "/api/admin/media",
  ]) {
    const anonymous = await call(path, { who: null }),
      customer = await call(path, { who: "customer" });
    assert.equal(anonymous.status, 401, path);
    assert.equal(customer.status, 403, path);
    assert.equal(anonymous.headers.get("cache-control"), "no-store");
    if (typeof anonymous.data === "string") {
      assert.ok(!anonymous.data.includes("settings-form"));
      assert.ok(!anonymous.data.includes("content-form"));
    }
  }
  assert.equal((await call("/admin")).status, 200);
  assert.equal((await call("/admin.js")).status, 200);
  assert.equal(
    (await call("/admin")).headers.get("x-robots-tag"),
    "noindex, nofollow",
  );
});
test("draft is private, preview escapes text, publish changes server-rendered SEO and copy", async (t) => {
  const { call } = setup(t);
  const original = (await call("/api/admin/content")).data;
  assert.equal(original.version, 0);
  const content = {
    ...original.draft,
    hero_title_1: "BẢN NHÁP <script>alert(1)</script>",
    page_title: "AROFINE <b>Tiêu đề mới</b>",
    meta_description: 'Nội dung "mới" & rõ ràng',
    moments_visible: false,
  };
  const saved = await call("/api/admin/content", {
    method: "PATCH",
    body: { version: 0, content },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.version, 1);
  const before = await call("/", { who: null });
  assert.ok(!before.data.includes("BẢN NHÁP"));
  assert.ok(!before.data.includes("review-notes"));
  assert.ok(!before.data.includes('id="admin-link"'));
  const preview = await call("/?preview=1");
  assert.equal(preview.status, 200);
  assert.ok(preview.data.includes("BẢN NHÁP &lt;script&gt;"));
  assert.ok(!preview.data.includes("<script>alert(1)</script>"));
  assert.ok(preview.data.includes("CHỈ ADMIN"));
  assert.match(
    preview.data,
    /<section[^>]*data-visible="moments_visible"[^>]* hidden(?:="")?>/,
  );
  const published = await call("/api/admin/content/publish", {
    method: "POST",
    body: { version: 1 },
  });
  assert.equal(published.status, 200);
  assert.equal(published.data.version, 2);
  const after = await call("/", { who: null });
  assert.ok(after.data.includes("BẢN NHÁP &lt;script&gt;"));
  assert.ok(
    after.data.includes(
      "<title>AROFINE &lt;b&gt;Tiêu đề mới&lt;/b&gt;</title>",
    ),
  );
  assert.ok(after.data.includes("Nội dung &quot;mới&quot; &amp; rõ ràng"));
  assert.ok(!after.data.includes("CHỈ ADMIN"));
  const pub = (await call("/api/content", { who: null })).data;
  assert.equal(pub.content.hero_title_1, content.hero_title_1);
  assert.equal("draft" in pub, false);
  assert.equal("updatedBy" in pub, false);
  await call("/api/admin/content", {
    method: "PATCH",
    body: {
      version: 2,
      content: { ...content, hero_title_1: "BẢN NHÁP THỨ HAI" },
    },
  });
  assert.ok(
    !(await call("/", { who: null })).data.includes("BẢN NHÁP THỨ HAI"),
  );
});
test("CMS rejects stale saves and stale publish without losing the current draft", async (t) => {
  const { call } = setup(t);
  assert.equal(
    (
      await call("/api/admin/content", {
        method: "PATCH",
        body: {
          version: 0,
          content: { ...defaultContent, hero_title_1: "Một" },
        },
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call("/api/admin/content", {
        method: "PATCH",
        body: {
          version: 0,
          content: { ...defaultContent, hero_title_1: "Hai" },
        },
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await call("/api/admin/content/publish", {
        method: "POST",
        body: { version: 2 },
      })
    ).status,
    409,
  );
  assert.equal(
    (await call("/api/admin/content")).data.draft.hero_title_1,
    "Một",
  );
  assert.equal(
    (await call("/api/content")).data.content.hero_title_1,
    defaultContent.hero_title_1,
  );
});
test("CMS validation forbids unknown fields, invalid images and oversized payloads", async (t) => {
  const { call } = setup(t);
  for (const patch of [
    { not_a_field: "x" },
    { hero_image: "javascript:alert(1)" },
    { hero_image: "data:image/svg+xml,x" },
    { hero_image: "https://user:password@example.com/img.webp" },
    { hero_image: "" },
    { page_title: "" },
    { story_visible: "false" },
  ]) {
    assert.equal(
      (
        await call("/api/admin/content", {
          method: "PATCH",
          body: { version: 0, content: { ...defaultContent, ...patch } },
        })
      ).status,
      422,
    );
  }
  assert.equal(
    (
      await call("/api/admin/content", {
        method: "PATCH",
        body: {
          version: 0,
          content: { ...defaultContent, story_body_1: "x".repeat(70000) },
        },
      })
    ).status,
    413,
  );
});
test("customers cannot write draft or publish or upload any media", async (t) => {
  const { call, objects, DB } = setup(t);
  for (const who of [null, "customer"]) {
    for (const [path, method, body] of [
      ["/api/admin/content", "PATCH", { version: 0, content: defaultContent }],
      ["/api/admin/content/publish", "POST", { version: 1 }],
      ["/api/admin/media", "POST", form()],
    ]) {
      assert.equal(
        (await call(path, { method, body, who })).status,
        who ? 403 : 401,
      );
    }
  }
  assert.equal(objects.size, 0);
  assert.equal(
    (await DB.prepare("SELECT COUNT(*) AS n FROM site_content").first()).n,
    0,
  );
});
test("uploaded images persist as safe media and can be used on published pages and products", async (t) => {
  const { call, objects } = setup(t);
  const uploaded = await call("/api/admin/media", {
    method: "POST",
    body: form(validImage, "image/svg+xml", "not-an-svg.html"),
  });
  assert.equal(uploaded.status, 201);
  assert.equal(uploaded.data.image.mime, "image/webp");
  assert.equal(objects.size, 1);
  const url = uploaded.data.image.url;
  assert.match(url, /^\/media\/[a-f0-9-]{36}$/);
  const image = await call(url, { who: null });
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/webp");
  assert.equal(image.headers.get("x-content-type-options"), "nosniff");
  assert.equal(image.headers.get("content-disposition"), "inline");
  const library = (await call("/api/admin/media")).data.images;
  assert.equal(library.length, 1);
  assert.equal(library[0].url, url);
  assert.equal("owner_id" in library[0], false);
  const content = { ...defaultContent, hero_image: url };
  assert.equal(
    (
      await call("/api/admin/content", {
        method: "PATCH",
        body: { version: 0, content },
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await call("/api/admin/content/publish", {
        method: "POST",
        body: { version: 1 },
      })
    ).status,
    200,
  );
  assert.ok(
    (await call("/", { who: null })).data.includes('src="' + url + '"'),
  );
  await call("/api/admin/bootstrap", { method: "POST", body: {} });
  const p = (await call("/api/admin/products")).data.products[0];
  assert.equal(
    (
      await call("/api/admin/products/" + p.id, {
        method: "PATCH",
        body: { ...p, imageUrl: url },
      })
    ).status,
    200,
  );
  assert.equal(
    (await call("/api/menu", { who: null })).data.products.find(
      (row) => row.id === p.id,
    ).imageUrl,
    url,
  );
});
test("media upload rejects HTML masquerading as image, oversize streams and missing storage", async (t) => {
  const { call, env, objects } = setup(t);
  assert.equal(
    (
      await call("/api/admin/media", {
        method: "POST",
        body: form(
          Buffer.from("<svg><script>alert(1)</script></svg>"),
          "image/png",
          "fake.png",
        ),
      })
    ).status,
    415,
  );
  assert.equal(
    (
      await call("/api/admin/media", {
        method: "POST",
        body: form(),
        headers: { "content-length": String(6 * 1024 * 1024 + 1) },
      })
    ).status,
    413,
  );
  assert.equal(objects.size, 0);
  delete env.MEDIA;
  assert.equal(
    (await call("/api/admin/media", { method: "POST", body: form() })).status,
    503,
  );
});
test("failed metadata insert cleans up the newly uploaded object", async (t) => {
  const { call, DB, objects } = setup(t);
  const original = DB.prepare;
  DB.prepare = (sql) => {
    if (sql.startsWith("INSERT INTO media"))
      return {
        bind() {
          return {
            async run() {
              throw Error("fixture database failure");
            },
          };
        },
      };
    return original(sql);
  };
  assert.equal(
    (await call("/api/admin/media", { method: "POST", body: form() })).status,
    500,
  );
  assert.equal(objects.size, 0);
});
