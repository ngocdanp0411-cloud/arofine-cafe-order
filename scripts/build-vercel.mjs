import { mkdir, copyFile, readdir, rm, writeFile } from "node:fs/promises";
await rm("public", { recursive: true, force: true });
await mkdir("public/assets", { recursive: true });
let count = 0;
for (const file of await readdir("assets")) {
  if (!/\.(woff2|webp)$/.test(file)) continue;
  await copyFile("assets/" + file, "public/assets/" + file); count++;
}
await writeFile("public/robots.txt", "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n");
console.log(`Vercel build ready: ${count} public assets; storefront, admin and APIs served by protected Node handlers.`);
