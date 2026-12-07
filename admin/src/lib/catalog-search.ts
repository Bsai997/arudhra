export function normalizeCatalogSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function matchesCatalogSearch(values: string[], query: string) {
  const normalizedQuery = normalizeCatalogSearch(query);
  if (!normalizedQuery) return true;

  const searchableText = normalizeCatalogSearch(values.join(" "));
  const compactSearchableText = searchableText.replace(/\s/g, "");
  return normalizedQuery
    .split(" ")
    .every((term) => searchableText.includes(term) || compactSearchableText.includes(term));
}
