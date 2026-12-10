import { postgresAdapter } from "./postgres.mjs";
import { encodeValue, decodeValue } from "./database-wire.mjs";

export function createGatewayDatabase(url, token, fetcher = fetch) {
  if (!url?.startsWith("https://") || !/^[a-f0-9]{64}$/.test(token ?? "")) throw Error("Database gateway configuration required");
  async function send(statements, transaction) {
    const response = await fetcher(url, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(25000),
      headers: { authorization: "Bearer " + token, "content-type": "application/json", "x-region": "ap-southeast-1" },
      body: JSON.stringify({ transaction, statements: statements.map(({ sql, args }) => ({ sql, args: args.map(encodeValue) })) }),
    });
    if (!response.ok) throw Object.assign(Error("Database gateway unavailable"), { code: "gateway_" + response.status });
    const result = await response.json();
    return result.results.map(({ rows, count }) => {
      const decoded = rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, decodeValue(value)])));
      decoded.count = count; return decoded;
    });
  }
  const client = {
    unsafe: async (sql, args) => (await send([{ sql, args }], false))[0],
    begin: async (callback) => {
      const queued = [];
      // postgresAdapter.batch awaits each unsafe call. Queue them without network
      // I/O, then send the complete set as one real Postgres transaction.
      await callback({ unsafe: async (sql, args) => { queued.push({ sql, args }); return Object.assign([], { count: 0 }); } });
      const results = await send(queued, true);
      return results.map((rows) => ({ success: true, results: Array.from(rows), meta: { changes: rows.count ?? rows.length } }));
    },
    end: async () => {},
  };
  return postgresAdapter(client);
}
