import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createDatabase } from "./local-db.mjs";
import { handleRequest } from "../server/index.mjs";
import { createLocalMedia } from "./local-media.mjs";
const args = process.argv.slice(2),
  at = args.indexOf("--port"),
  port = Number(at < 0 ? (process.env.PORT ?? 3000) : args[at + 1]);
const DB = createDatabase(process.env.LOCAL_DB_PATH ?? ".local/arofine.sqlite");
const env = {
  DB,
  MEDIA: createLocalMedia(process.env.LOCAL_MEDIA_PATH ?? ".local/media"),
  ADMIN_EMAILS: process.env.ADMIN_EMAILS ?? "owner@arofine.test",
  AROFINE_SERVICE_KEY: process.env.AROFINE_SERVICE_KEY ?? "",
};
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".ttf": "font/ttf",
  ".webp": "image/webp",
  ".png": "image/png",
};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://" + req.headers.host);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers))
      if (v && !k.startsWith("oai-authenticated-"))
        headers.set(k, Array.isArray(v) ? v.join(",") : v);
    const loopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
      req.socket.remoteAddress,
    );
    if (
      process.env.LOCAL_DEV_AUTH === "1" &&
      loopback &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    ) {
      headers.set("oai-authenticated-user-id", "local-owner");
      headers.set(
        "oai-authenticated-user-email",
        env.ADMIN_EMAILS.split(",")[0],
      );
    }
    let body;
    if (!["GET", "HEAD"].includes(req.method)) {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        const max =
          url.pathname === "/api/admin/media"
            ? 6 * 1024 * 1024
            : url.pathname === "/api/admin/content"
              ? 65536
              : 32768;
        if (size > max) {
          res.writeHead(413);
          res.end("Payload too large");
          return;
        }
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
    }
    const request = new Request(url, {
      method: req.method,
      headers,
      body,
      duplex: body ? "half" : undefined,
    });
    let response;
    if (url.pathname.startsWith("/api/"))
      response = await handleRequest(request, env, {});
    else {
      const route =
        url.pathname === "/"
          ? "index.html"
          : ["/admin", "/admin/"].includes(url.pathname)
            ? "admin.html"
            : url.pathname.slice(1);
      const asset = route.startsWith("assets/");
      const base = path.resolve(asset ? "assets" : "src");
      const file = path.resolve(base, asset ? route.slice(7) : route);
      if (!file.startsWith(base + path.sep)) throw Error("Not found");
      try {
        const data = await readFile(file);
        const key = "/" + route;
        response = await handleRequest(request, env, {
          [key]: {
            type: mime[path.extname(file)] ?? "application/octet-stream",
            data: data.toString("base64"),
          },
        });
      } catch {
        response = await handleRequest(request, env, {});
      }
    }
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end("Server error");
  }
}).listen(port, process.env.DEV_HOST ?? "0.0.0.0", () =>
  console.log(
    `AROFINE backend: http://localhost:${server.address().port}; database .local/arofine.sqlite; local owner auth ${process.env.LOCAL_DEV_AUTH === "1" ? "enabled for loopback only" : "disabled"}`,
  ),
);
