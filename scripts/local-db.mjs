import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
export function createDatabase(file = ":memory:", migrationDir = "drizzle") {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new DatabaseSync(file);
  sqlite.exec("PRAGMA foreign_keys=ON");
  sqlite.exec(
    "CREATE TABLE IF NOT EXISTS __local_migrations (name TEXT PRIMARY KEY)",
  );
  for (const name of readdirSync(migrationDir)
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    if (
      !sqlite
        .prepare("SELECT name FROM __local_migrations WHERE name=?")
        .get(name)
    ) {
      sqlite.exec("BEGIN");
      try {
        sqlite.exec(readFileSync(path.join(migrationDir, name), "utf8"));
        sqlite
          .prepare("INSERT INTO __local_migrations(name) VALUES (?)")
          .run(name);
        sqlite.exec("COMMIT");
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    }
  }
  class Statement {
    constructor(sql, args = []) {
      this.sql = sql;
      this.args = args;
    }
    bind(...args) {
      return new Statement(this.sql, args);
    }
    _exec(mode) {
      const statement = sqlite.prepare(this.sql);
      if (mode === "all")
        return { results: statement.all(...this.args), success: true };
      if (mode === "first") return statement.get(...this.args) ?? null;
      const r = statement.run(...this.args);
      return {
        success: true,
        meta: {
          changes: Number(r.changes),
          last_row_id: Number(r.lastInsertRowid),
        },
      };
    }
    async all() {
      return this._exec("all");
    }
    async first() {
      return this._exec("first");
    }
    async run() {
      return this._exec("run");
    }
  }
  return {
    prepare: (sql) => new Statement(sql),
    batch: async (statements) => {
      sqlite.exec("BEGIN");
      try {
        const result = statements.map((s) => s._exec("run"));
        sqlite.exec("COMMIT");
        return result;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
    close: () => sqlite.close(),
    sqlite,
  };
}
