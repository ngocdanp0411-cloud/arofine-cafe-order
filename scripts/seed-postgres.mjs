import { readFile } from "node:fs/promises";
import { createPostgresDatabase } from "../server/postgres.mjs";
import { createGatewayDatabase } from "../server/gateway-client.mjs";
export async function seedPostgres(db, catalog, mediaLoader) {
  for (const table of ["products", "settings", "site_content", "media", "media_objects", "orders", "admin_accounts"])
    if (Number((await db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).first()).count) !== 0)
      throw Error("Refusing to overwrite a nonempty database: " + table);
  const statements = [];
  for (const product of catalog.products) {
    const fields = Object.keys(product);
    statements.push(db.prepare(`INSERT INTO products (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`).bind(...fields.map((field) => product[field])));
  }
  for (const setting of catalog.settings)
    statements.push(db.prepare("INSERT INTO settings (key,value) VALUES (?,?)").bind(setting.key, setting.value));
  for (const media of catalog.media) {
    const bytes = await mediaLoader(media.id);
    if (bytes.length !== media.size) throw Error("Media size mismatch: " + media.id);
    statements.push(db.prepare("INSERT INTO media (id,object_key,filename,mime,size,owner_id,created_at) VALUES (?,?,?,?,?,?,?)")
      .bind(media.id, media.object_key, media.filename, media.mime, media.size, "migration", media.created_at));
    statements.push(db.prepare("INSERT INTO media_objects (object_key,body) VALUES (?,?)").bind(media.object_key, Buffer.from(bytes)));
  }
  const content = JSON.stringify(catalog.published.content), time = catalog.published.publishedAt ?? new Date().toISOString();
  statements.push(db.prepare("INSERT INTO site_content (id,draft_json,published_json,version,published_version,updated_by,updated_at,published_at) VALUES ('homepage',?,?,?,?,?,?,?)")
    .bind(content, content, catalog.published.version + 1, catalog.published.version, "migration", time, time));
  await db.batch(statements);
  return { products: catalog.products.length, media: catalog.media.length, publishedVersion: catalog.published.version };
}
if (process.argv[1]?.endsWith("seed-postgres.mjs")) {
  const db = process.env.AROFINE_DB_GATEWAY_URL
    ? createGatewayDatabase(process.env.AROFINE_DB_GATEWAY_URL, process.env.AROFINE_DB_GATEWAY_TOKEN)
    : createPostgresDatabase(process.env.DATABASE_URL);
  try {
    const catalog = JSON.parse(await readFile("data/deployment-catalog.json", "utf8"));
    console.log(await seedPostgres(db, catalog, (id) => readFile("data/deployment-media/" + id)));
  } finally { await db.close(); }
}
