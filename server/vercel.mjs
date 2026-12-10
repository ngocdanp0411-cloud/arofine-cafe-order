import { readFile } from "node:fs/promises";
import { handleRequest, secure } from "./index.mjs";
import { createPostgresDatabase } from "./postgres.mjs";
import { createPostgresMedia } from "./postgres-media.mjs";
import { createGatewayDatabase } from "./gateway-client.mjs";
import { createAuth } from "./auth.mjs";

let database, assetPromise;
function assets() {
  return assetPromise ??= (async () => {
    const types = { html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8" };
    const map = {};
    for (const name of ["index.html", "styles.css", "refinements.css", "mobile.css", "app.js", "admin.html", "admin.js", "content-schema.js", "ui-icons.js", "storefront-utils.js", "auth.html", "auth.css", "auth.js"])
      map["/" + name] = { data: (await readFile(new URL("../src/" + name, import.meta.url))).toString("base64"), type: types[name.split(".").pop()] };
    return map;
  })().catch((error) => { assetPromise = undefined; throw error; });
}

export function createVercelHandler({ db, env, media, getAssets = assets } = {}) {
  return async function serve(incoming) {
    try {
      const runtime = env ?? process.env;
      if (!runtime.AROFINE_SESSION_SECRET || !runtime.AROFINE_SETUP_TOKEN_SHA256)
        return secure(Response.json({ error: "Website đang được cấu hình. Vui lòng quay lại sau." }, { status: 503, headers: { "retry-after": "300" } }), true);
      const DB = db ?? (database ??= runtime.AROFINE_DB_GATEWAY_URL
        ? createGatewayDatabase(runtime.AROFINE_DB_GATEWAY_URL, runtime.AROFINE_DB_GATEWAY_TOKEN)
        : createPostgresDatabase(runtime.DATABASE_URL));
      // Headers from browsers/proxies cannot assert an owner or use a maintenance key.
      const headers = new Headers(incoming.headers);
      for (const key of [...headers.keys()]) if (key.startsWith("oai-authenticated-") || key === "x-arofine-service-key") headers.delete(key);
      const request = new Request(incoming, { headers });
      const url = new URL(request.url), path = url.pathname;
      const auth = createAuth(DB, runtime);
      const visitor = auth.guest(request);
      let response = await auth.handle(request);
      if (!response) {
        const actor = await auth.actor(request, visitor);
        const map = await getAssets();
        if (["/admin/login", "/admin/setup"].includes(path)) {
          response = new Response(atob(map["/auth.html"].data), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
        } else if ((["/admin", "/admin/", "/admin.html"].includes(path) || (path === "/" && url.searchParams.get("preview") === "1")) && !actor.admin) {
          response = new Response(null, { status: 303, headers: { location: "/admin/login", "cache-control": "no-store" } });
        } else {
          response = await handleRequest(request, { DB, MEDIA: media ?? createPostgresMedia(DB), resolveIdentity: async () => actor }, map);
        }
      }
      response = secure(response, path.startsWith("/api/"));
      if (visitor.cookie) response.headers.append("set-cookie", visitor.cookie);
      return response;
    } catch (error) {
      // Do not log credentials, SQL parameters, contacts, or error messages containing URLs.
      console.error("AROFINE Vercel request failed", { name: error.name, code: error.code ?? "unknown" });
      return secure(Response.json({ error: "Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại." }, { status: 503 }), true);
    }
  };
}
