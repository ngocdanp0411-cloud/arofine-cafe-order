import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse } from "parse5";
import { renderContentHtml } from "../server/content.mjs";
import { defaultContent, contentFields } from "../src/content-schema.js";
const source = await readFile("src/index.html", "utf8");
const attr = (node, key) => node.attrs?.find((a) => a.name === key)?.value;
function all(node, predicate) {
  return [
    ...(predicate(node) ? [node] : []),
    ...(node.childNodes ?? []).flatMap((child) => all(child, predicate)),
  ];
}
function checkStructure(html) {
  const document = parse(html);
  const main = all(document, (n) => attr(n, "id") === "main");
  assert.equal(main.length, 1, "Exactly one main region");
  assert.equal(main[0].tagName, "main");
  assert.equal(
    main[0].parentNode.tagName,
    "body",
    "Main must not be trapped in the bag button or SVG",
  );
  for (const id of [
    "product-dialog",
    "bag-dialog",
    "checkout-dialog",
    "orders-dialog",
  ]) {
    const dialog = all(document, (n) => attr(n, "id") === id)[0];
    assert.equal(
      dialog?.parentNode.tagName,
      "body",
      id + " must be a top-level dialog",
    );
  }
  for (const svg of all(document, (n) => n.tagName === "svg"))
    assert.equal(
      all(svg, (n) =>
        ["main", "form", "dialog", "button", "footer", "section"].includes(
          n.tagName,
        ),
      ).length,
      0,
      "SVG cannot contain page or checkout controls",
    );
  const buttons = all(document, (n) => n.tagName === "button");
  for (const button of buttons)
    assert.equal(
      all(button, (n) =>
        ["main", "form", "dialog", "footer", "section"].includes(n.tagName),
      ).length,
      0,
      "A button cannot wrap the page",
    );
  return document;
}
test("storefront and checkout remain valid top-level HTML after CMS rendering", () => {
  checkStructure(source);
  checkStructure(renderContentHtml(source, defaultContent));
  checkStructure(
    renderContentHtml(
      source,
      {
        ...defaultContent,
        hero_title_1: 'Nội dung <script> & "dài"',
        moments_visible: false,
      },
      { preview: true },
    ),
  );
});
test("CMS fields survive parsing into HTML, with all public sections available", () => {
  const doc = checkStructure(renderContentHtml(source, defaultContent));
  for (const field of contentFields) {
    if (
      ["page_title", "meta_description"].includes(field.key) ||
      field.key.endsWith("_alt")
    )
      continue;
    const key =
      field.type === "image"
        ? "data-image"
        : field.type === "boolean"
          ? "data-visible"
          : "data-copy";
    assert.ok(
      all(doc, (node) => attr(node, key) === field.key).length,
      field.key + " must remain editable and rendered",
    );
  }
  for (const id of ["menu", "moments", "story"])
    assert.equal(
      all(doc, (n) => attr(n, "id") === id).length,
      1,
      id + " is reachable",
    );
});
