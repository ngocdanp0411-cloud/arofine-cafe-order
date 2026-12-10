import postgres from "npm:postgres@4.3.0";
import { createDatabaseGateway } from "../../../server/database-gateway.mjs";

let ready: Promise<(request: Request) => Promise<Response>> | undefined;
async function initialize() {
  const original = Deno.env.get("SUPABASE_DB_URL");
  if (!original) throw Error("missing_database_environment");
  const bootstrap = postgres(original, { prepare: false, max: 1, ssl: "require", connect_timeout: 10 });
  let password: string, expectedHash: string;
  try {
    const [row] = await bootstrap.unsafe("SELECT v.decrypted_secret AS password,c.key_hash FROM vault.decrypted_secrets v CROSS JOIN arofine.gateway_configuration c WHERE v.name='arofine_runtime_password' AND c.id=1");
    if (!row) throw Error("missing_gateway_configuration");
    password = row.password; expectedHash = row.key_hash;
  } finally { await bootstrap.end(); }
  const connection = new URL(original);
  const username = decodeURIComponent(connection.username);
  connection.username = username.startsWith("postgres.") ? "arofine_runtime." + username.slice(9) : "arofine_runtime";
  connection.password = password;
  const client = postgres(connection.toString(), { prepare: false, max: 3, ssl: "require", connect_timeout: 10, idle_timeout: 20, connection: { search_path: "arofine", statement_timeout: 15000 } });
  return createDatabaseGateway({ client, expectedHash });
}
Deno.serve(async (request) => {
  try {
    ready ??= initialize().catch((error) => { ready = undefined; throw error; });
    return await (await ready)(request);
  } catch (error) {
    console.error("AROFINE database initialization failed", { code: error.code ?? "unknown", name: error.name });
    return Response.json({ error: "database_unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
});
