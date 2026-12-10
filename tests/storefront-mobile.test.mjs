import test from "node:test";
import assert from "node:assert/strict";
import { filterMenu, dialogViewport } from "../src/storefront-utils.js";

const menu = [
  { id: "black", name: "Cafe Đen", category: "coffee", description: "Cà phê đen." },
  { id: "sapa", name: "Sapa", category: "coffee", description: "Espresso, kem tươi." },
  { id: "tea", name: "Trà Mơ", category: "tea", description: "Trà mơ." },
  { id: "matcha", name: "Matcha Latte", category: "matcha", description: "Matcha latte." },
];
test("phone menu search accepts Vietnamese accents, unaccented words and category terms", () => {
  assert.deepEqual(filterMenu(menu, "all", "  CA PHE đen ").map(p => p.id), ["black"]);
  assert.deepEqual(filterMenu(menu, "all", "tra mo").map(p => p.id), ["tea"]);
  assert.deepEqual(filterMenu(menu, "all", "cà phê").map(p => p.id), ["black", "sapa"]);
  assert.deepEqual(filterMenu(menu, "all", "").map(p => p.id), menu.map(p => p.id));
});
test("search respects selected group, empty results and source menu order without mutating products", () => {
  const before = structuredClone(menu);
  assert.deepEqual(filterMenu(menu, "coffee", "matcha"), []);
  assert.deepEqual(filterMenu(menu, "tea", ""), [menu[2]]);
  assert.deepEqual(filterMenu(menu, "all", "<script>"), []);
  assert.deepEqual(menu, before);
});
test("phone sheets fit both overlay and resized keyboard viewports and browser panning", () => {
  assert.deepEqual(dialogViewport(844, 844), { height: 844, bottom: 0 });
  assert.deepEqual(dialogViewport(844, 480), { height: 480, bottom: 364 });
  assert.deepEqual(dialogViewport(480, 480), { height: 480, bottom: 0 });
  assert.deepEqual(dialogViewport(844, 480, 40), { height: 480, bottom: 324 });
  assert.deepEqual(dialogViewport(844, 900), { height: 844, bottom: 0 });
  assert.deepEqual(dialogViewport(844, 480, -10), { height: 480, bottom: 364 });
});
test("viewport sizing yields control during pinch zoom and ignores unusable geometry", () => {
  assert.equal(dialogViewport(844, 422, 0, 2), null);
  assert.equal(dialogViewport(844, 0), null);
  assert.equal(dialogViewport(844, NaN), null);
});
