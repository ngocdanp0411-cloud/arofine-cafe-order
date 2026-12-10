const categoryTerms = {
  coffee: "cà phê coffee",
  matcha: "matcha",
  tea: "trà trái cây tea",
  other: "đồ uống khác",
};

export function normalizeSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

export function filterMenu(products, category, query) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (category !== "all" && p.category !== category) return false;
    const text = normalizeSearch(
      `${p.name} ${p.description ?? ""} ${categoryTerms[p.category] ?? ""}`,
    );
    return terms.every((term) => text.includes(term));
  });
}

// Pinching must remain browser-controlled; only adapt to an unzoomed visual viewport.
export function dialogViewport(layoutHeight, visualHeight, offsetTop = 0, scale = 1) {
  if (![layoutHeight, visualHeight, offsetTop, scale].every(Number.isFinite) ||
      layoutHeight <= 0 || visualHeight <= 0 || Math.abs(scale - 1) > 0.01) return null;
  const height = Math.min(layoutHeight, visualHeight);
  return {
    height,
    bottom: Math.max(0, layoutHeight - height - Math.max(0, offsetTop)),
  };
}
