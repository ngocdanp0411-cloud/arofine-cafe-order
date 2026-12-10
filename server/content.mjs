import { parse, parseFragment, serialize } from "parse5";
import { contentFields, defaultContent } from "../src/content-schema.js";
import { ApiError, requireValue, cleanText } from "./domain.mjs";
export function imageUrl(value) {
  const text = cleanText(value, 1000, false);
  if (
    /^\/media\/[a-f0-9-]{36}$/.test(text) ||
    /^\/assets\/[a-zA-Z0-9._-]+\.(webp|png|jpg|jpeg)$/.test(text)
  )
    return text;
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new ApiError(422, "Ảnh phải là ảnh đã tải lên hoặc đường dẫn HTTPS.");
  }
  requireValue(
    url.protocol === "https:" && !url.username && !url.password,
    "Đường dẫn ảnh không hợp lệ.",
  );
  return url.href;
}
export function validateContent(input) {
  requireValue(
    input && typeof input === "object" && !Array.isArray(input),
    "Nội dung không hợp lệ.",
  );
  const keys = Object.keys(input);
  requireValue(
    keys.length === contentFields.length &&
      keys.every((k) => Object.hasOwn(defaultContent, k)),
    "Nội dung thiếu trường hoặc có trường không hỗ trợ.",
  );
  return Object.fromEntries(
    contentFields.map((f) => {
      const value = input[f.key];
      if (f.type === "boolean") {
        requireValue(
          typeof value === "boolean",
          "Trạng thái hiển thị không hợp lệ.",
        );
        return [f.key, value];
      }
      const text = cleanText(value, f.max, false);
      if (f.type === "image") requireValue(!!text, "Không để trống ảnh.");
      if (f.key === "page_title")
        requireValue(!!text, "Không để trống tiêu đề website.");
      return [f.key, f.type === "image" ? imageUrl(text) : text];
    }),
  );
}
export async function contentState(db) {
  const row = await db
    .prepare("SELECT * FROM site_content WHERE id='homepage'")
    .first();
  return {
    draft: { ...defaultContent, ...(row ? JSON.parse(row.draft_json) : {}) },
    published: {
      ...defaultContent,
      ...(row ? JSON.parse(row.published_json) : {}),
    },
    version: row?.version ?? 0,
    publishedVersion: row?.published_version ?? 0,
    updatedAt: row?.updated_at ?? null,
    publishedAt: row?.published_at ?? null,
  };
}
export function renderContentHtml(html, content, { preview = false } = {}) {
  const document = parse(html);
  const attr = (node, name) =>
    node.attrs?.find((attribute) => attribute.name === name)?.value;
  const setAttr = (node, name, value) => {
    const existing = node.attrs.find((attribute) => attribute.name === name);
    if (existing) existing.value = String(value);
    else node.attrs.push({ name, value: String(value) });
  };
  const setText = (node, value) => {
    node.childNodes = [
      { nodeName: "#text", value: String(value), parentNode: node },
    ];
  };
  let body;
  const visit = (node) => {
    if (node.tagName === "body") body = node;
    const copyKey = attr(node, "data-copy");
    if (copyKey && Object.hasOwn(content, copyKey))
      setText(node, content[copyKey]);
    const imageKey = attr(node, "data-image");
    if (imageKey && Object.hasOwn(content, imageKey)) {
      setAttr(node, "src", content[imageKey]);
      const altKey =
        imageKey === "brand_logo" ? "brand_logo_alt" : imageKey + "_alt";
      if (Object.hasOwn(content, altKey)) setAttr(node, "alt", content[altKey]);
    }
    const visibleKey = attr(node, "data-visible");
    if (visibleKey && Object.hasOwn(content, visibleKey)) {
      node.attrs = node.attrs.filter(
        (attribute) => attribute.name !== "hidden",
      );
      if (content[visibleKey] === false) setAttr(node, "hidden", "");
    }
    if (node.tagName === "title") setText(node, content.page_title);
    if (node.tagName === "meta" && attr(node, "name") === "description")
      setAttr(node, "content", content.meta_description);
    for (const child of node.childNodes ?? []) visit(child);
  };
  visit(document);
  if (preview && body) {
    const fragment = parseFragment(
      '<div class="cms-preview-banner"><b>BẢN XEM TRƯỚC · CHỈ ADMIN</b> Khách vẫn thấy bản đã xuất bản. <a href="/admin">Về quản trị</a></div>',
    );
    for (const child of fragment.childNodes) child.parentNode = body;
    body.childNodes.unshift(...fragment.childNodes);
  }
  return serialize(document);
}
