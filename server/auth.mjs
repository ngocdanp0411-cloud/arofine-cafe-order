import { randomBytes, createHash, createHmac, timingSafeEqual, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(scryptCallback);
const SESSION_AGE = 12 * 60 * 60;
const SESSION_COOKIE = "__Host-arofine-admin";
const GUEST_COOKIE = "__Host-arofine-guest";
export const digest = (value) => createHash("sha256").update(value).digest("hex");
const equal = (a, b) => typeof a === "string" && typeof b === "string" && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function cookies(request) {
  return Object.fromEntries((request.headers.get("cookie") ?? "").split(";").map((part) => {
    const i = part.indexOf("="); return [part.slice(0, i).trim(), part.slice(i + 1).trim()];
  }).filter(([key]) => key));
}
function cookie(name, value, age) { return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`; }
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { "cache-control": "no-store", ...headers } });
export async function passwordHash(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt:${salt}:${hash.toString("hex")}`;
}
export async function passwordMatches(password, encoded) {
  const [algorithm, salt, hash] = String(encoded).split(":");
  if (algorithm !== "scrypt" || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash)) return false;
  const computed = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return equal(computed.toString("hex"), hash);
}

export function createAuth(db, env) {
  const sign = (id) => createHmac("sha256", env.AROFINE_SESSION_SECRET).update(id).digest("hex");
  function guest(request) {
    const value = cookies(request)[GUEST_COOKIE] ?? "";
    const [id, signature] = value.split(".");
    if (/^[a-f0-9]{64}$/.test(id) && equal(signature, sign(id))) return { id, cookie: null };
    const fresh = randomBytes(32).toString("hex");
    return { id: fresh, cookie: cookie(GUEST_COOKIE, fresh + "." + sign(fresh), 365 * 24 * 3600) };
  }
  async function actor(request, visitor) {
    const token = cookies(request)[SESSION_COOKIE];
    if (/^[a-f0-9]{64}$/.test(token ?? "")) {
      const session = await db.prepare("SELECT s.account_id FROM admin_sessions s JOIN admin_accounts a ON a.id=s.account_id AND a.version=s.account_version WHERE s.token_hash=? AND s.expires_at>?")
        .bind(digest(token), Date.now()).first();
      if (session) return { userId: session.account_id, email: null, admin: true, service: false };
    }
    return { userId: "guest:" + visitor.id, email: null, admin: false, service: false };
  }
  async function limited(request, action) {
    // Vercel overwrites x-forwarded-for. Never key a bucket by client identity headers.
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const bucket = Math.floor(Date.now() / 60000);
    const key = "auth:" + action + ":" + digest(ip) + ":" + bucket;
    const result = await db.prepare("INSERT INTO rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=rate_limits.count+1 WHERE rate_limits.count<8 RETURNING count")
      .bind(key, (bucket + 2) * 60000).first();
    return !!result;
  }
  async function issue(accountId, version) {
    const token = randomBytes(32).toString("hex");
    await db.batch([
      db.prepare("DELETE FROM admin_sessions WHERE expires_at<?").bind(Date.now()),
      db.prepare("INSERT INTO admin_sessions (token_hash,account_id,account_version,expires_at) VALUES (?,?,?,?)")
        .bind(digest(token), accountId, version, Date.now() + SESSION_AGE * 1000),
    ]);
    return json({ ok: true }, 200, { "set-cookie": cookie(SESSION_COOKIE, token, SESSION_AGE) });
  }
  async function handle(request) {
    const path = new URL(request.url).pathname;
    if (!path.startsWith("/api/auth/")) return null;
    if (request.method !== "POST") return json({ error: "Phương thức không hợp lệ." }, 405);
    if (request.headers.get("x-arofine-client") !== "1" || request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site" || request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return json({ error: "Nguồn yêu cầu không hợp lệ." }, 403);
    if (path === "/api/auth/logout") {
      const token = cookies(request)[SESSION_COOKIE];
      if (token) await db.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(digest(token)).run();
      return json({ ok: true }, 200, { "set-cookie": cookie(SESSION_COOKIE, "", 0) });
    }
    if (!["/api/auth/login", "/api/auth/setup", "/api/auth/password"].includes(path)) return json({ error: "Không tìm thấy API." }, 404);
    if (!await limited(request, path)) return json({ error: "Đã thử quá nhiều lần. Vui lòng đợi một phút." }, 429, { "retry-after": "60" });
    let body;
    try {
      const raw = await request.text();
      if (Buffer.byteLength(raw) > 4096) return json({ error: "Dữ liệu quá lớn." }, 413);
      body = JSON.parse(raw);
    } catch { return json({ error: "Dữ liệu không hợp lệ." }, 400); }
    if (typeof body.password !== "string" || body.password.length > 256) return json({ error: "Mật khẩu không hợp lệ." }, 422);
    if (path === "/api/auth/password") {
      const current = await actor(request, guest(request));
      if (!current.admin) return json({ error: "Bạn cần đăng nhập chủ quán." }, 401);
      if (typeof body.newPassword !== "string" || body.newPassword.length < 12 || body.newPassword.length > 256) return json({ error: "Mật khẩu mới cần từ 12 đến 256 ký tự." }, 422);
      const account = await db.prepare("SELECT password_hash FROM admin_accounts WHERE id='owner'").first();
      if (!await passwordMatches(body.password, account?.password_hash)) return json({ error: "Mật khẩu hiện tại chưa đúng." }, 401);
      const encoded = await passwordHash(body.newPassword);
      const changed = await db.prepare("UPDATE admin_accounts SET password_hash=?,version=version+1 WHERE id='owner' AND password_hash=? RETURNING id,version")
        .bind(encoded, account.password_hash).first();
      if (!changed) return json({ error: "Mật khẩu vừa thay đổi. Hãy đăng nhập lại." }, 409);
      await db.prepare("DELETE FROM admin_sessions WHERE account_id='owner' AND account_version<?").bind(changed.version).run();
      return issue("owner", changed.version);
    }
    if (path === "/api/auth/setup") {
      if (!env.AROFINE_SETUP_TOKEN_SHA256 || typeof body.setupToken !== "string" || !equal(digest(body.setupToken), env.AROFINE_SETUP_TOKEN_SHA256))
        return json({ error: "Liên kết kích hoạt không hợp lệ." }, 403);
      if (body.password.length < 12) return json({ error: "Dùng mật khẩu ít nhất 12 ký tự." }, 422);
      const encoded = await passwordHash(body.password);
      const claimed = await db.prepare("INSERT INTO admin_accounts (id,password_hash,created_at) VALUES ('owner',?,?) ON CONFLICT(id) DO NOTHING RETURNING id")
        .bind(encoded, new Date().toISOString()).first();
      if (!claimed) return json({ error: "Tài khoản chủ quán đã được kích hoạt. Hãy đăng nhập." }, 409);
      return issue(claimed.id, 1);
    }
    const account = await db.prepare("SELECT id,password_hash,version FROM admin_accounts WHERE id='owner'").first();
    // Use a real scrypt workload for an uninitialized owner as well.
    const encoded = account?.password_hash ?? "scrypt:" + "0".repeat(32) + ":" + "0".repeat(128);
    if (!await passwordMatches(body.password, encoded) || !account) return json({ error: "Mật khẩu chưa đúng." }, 401);
    return issue(account.id, account.version);
  }
  return { guest, actor, handle };
}
