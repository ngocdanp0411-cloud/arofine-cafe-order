import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
export function createLocalMedia(directory = ".local/media") {
  const root = path.resolve(directory);
  const file = (key) => {
    if (!/^images\/[a-f0-9-]{36}$/.test(key)) throw Error("Invalid object key");
    return path.join(root, key);
  };
  return {
    async put(key, bytes) {
      const target = file(key);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, bytes);
    },
    async get(key) {
      try {
        return { body: await readFile(file(key)) };
      } catch (e) {
        if (e.code === "ENOENT") return null;
        throw e;
      }
    },
    async delete(key) {
      try {
        await unlink(file(key));
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
    },
  };
}
