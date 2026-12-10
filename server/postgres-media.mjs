// Small owner-managed images live in the private database schema. No public write
// credentials or ephemeral serverless files. /media responses are immutable.
export function createPostgresMedia(db) {
  const validate = (key) => {
    if (!/^images\/[a-f0-9-]{36}$/.test(key)) throw Error("Invalid media key");
    return key;
  };
  return {
    put: (key, bytes) => db.prepare("INSERT INTO media_objects (object_key,body) VALUES (?,?)")
      .bind(validate(key), Buffer.from(bytes)).run(),
    async get(key) {
      const row = await db.prepare("SELECT body FROM media_objects WHERE object_key=?").bind(validate(key)).first();
      return row ? { body: row.body } : null;
    },
    delete: (key) => db.prepare("DELETE FROM media_objects WHERE object_key=?").bind(validate(key)).run(),
  };
}
