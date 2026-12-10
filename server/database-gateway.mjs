import { encodeValue, decodeValue } from "./database-wire.mjs";
const json = (data, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
async function tokenHash(value) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))].map((n) => n.toString(16).padStart(2, "0")).join("");
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let different = 0;
  for (let i = 0; i < a.length; i++) different |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return different === 0;
}
async function body(request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error("invalid_request");
  const chunks = []; let length = 0;
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    length += value.byteLength;
    if (length > 12 * 1024 * 1024) { await reader.cancel(); throw Error("payload_too_large"); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

// This endpoint is a server-to-server database transport, never a browser API.
// Every query runs on its own restricted LOGIN role, not the bootstrap postgres
// connection. That role cannot read vault/auth schemas, create objects, or grant
// privileges. The secret has the same app-data authority as a DB password.
export function createDatabaseGateway({ client, expectedHash }) {
  return async function handle(request) {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    const supplied = request.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!supplied || !equal(await tokenHash(supplied), expectedHash)) return json({ error: "unauthorized" }, 401);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return json({ error: "unsupported_media_type" }, 415);
    let input;
    try {
      input = await body(request);
      if (!input || !Array.isArray(input.statements) || input.statements.length < 1 || input.statements.length > 200 || typeof input.transaction !== "boolean") throw Error("invalid_request");
      for (const statement of input.statements) {
        if (typeof statement.sql !== "string" || statement.sql.length > 50000 || !/^(SELECT|INSERT|UPDATE|DELETE)\b/i.test(statement.sql.trim()) || !Array.isArray(statement.args) || statement.args.length > 2000) throw Error("invalid_request");
        statement.args = statement.args.map((arg) => {
          const decoded = decodeValue(arg);
          if (decoded !== null && !["string", "number", "boolean"].includes(typeof decoded) && !(decoded instanceof Uint8Array)) throw Error("invalid_request");
          return decoded;
        });
      }
    } catch (error) { return json({ error: error.message === "payload_too_large" ? "payload_too_large" : "invalid_request" }, error.message === "payload_too_large" ? 413 : 400); }
    try {
      const execute = async (connection) => {
        const results = [];
        for (const statement of input.statements) {
          const rows = await connection.unsafe(statement.sql, statement.args);
          results.push({ rows: Array.from(rows, (row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, encodeValue(value)]))), count: rows.count ?? rows.length });
        }
        return results;
      };
      const results = input.transaction ? await client.begin(execute) : await execute(client);
      return json({ results });
    } catch (error) {
      // SQL text, parameters and database errors can contain customer data/secrets.
      console.error("AROFINE database transport failed", { code: error.code ?? "unknown" });
      return json({ error: "database_error" }, 503);
    }
  };
}
