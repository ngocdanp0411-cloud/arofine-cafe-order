import postgres from "postgres";

// Keep domain SQL parameterized while adapting the small D1 interface to Postgres.
// Quotes/comments are scanned so literal question marks never become parameters.
export function postgresParameters(sql) {
  let result = "", position = 0, i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'" || ch === '"') {
      const quote = ch;
      result += sql[i++];
      while (i < sql.length) {
        const c = sql[i++]; result += c;
        if (c === quote) {
          if (sql[i] === quote) result += sql[i++];
          else break;
        }
      }
    } else if (sql.slice(i, i + 2) === "--") {
      const end = sql.indexOf("\n", i);
      if (end < 0) { result += sql.slice(i); break; }
      result += sql.slice(i, end + 1); i = end + 1;
    } else if (sql.slice(i, i + 2) === "/*") {
      const end = sql.indexOf("*/", i + 2);
      if (end < 0) throw Error("Unterminated SQL comment");
      result += sql.slice(i, end + 2); i = end + 2;
    } else {
      result += ch === "?" ? "$" + (++position) : ch; i++;
    }
  }
  return result;
}

export function postgresAdapter(client) {
  class Statement {
    constructor(sql, args = []) { this.sql = postgresParameters(sql); this.args = args; }
    bind(...args) { const statement = Object.create(Statement.prototype); statement.sql = this.sql; statement.args = args; return statement; }
    async execute(connection = client) { return connection.unsafe(this.sql, this.args); }
    async all() { return { success: true, results: Array.from(await this.execute()) }; }
    async first() { return (await this.execute())[0] ?? null; }
    async run() { const rows = await this.execute(); return { success: true, meta: { changes: rows.count ?? rows.length } }; }
  }
  return {
    prepare: (sql) => new Statement(sql),
    batch: (statements) => client.begin(async (transaction) => {
      const results = [];
      for (const statement of statements) {
        const rows = await statement.execute(transaction);
        results.push({ success: true, results: Array.from(rows), meta: { changes: rows.count ?? rows.length } });
      }
      return results;
    }),
    close: () => client.end(),
  };
}

export function createPostgresDatabase(url) {
  if (!url) throw Error("DATABASE_URL is required");
  return postgresAdapter(postgres(url, {
    ssl: "require", max: 3, prepare: false,
    connect_timeout: 10, idle_timeout: 20,
    connection: { search_path: "arofine", statement_timeout: 15000 },
  }));
}
