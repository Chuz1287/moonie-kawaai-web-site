export function normalizeContentSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-MX").trim();
}

export function pageCollections(pages: { collection: string }[]) {
  const collections = new Map<string, string>();
  for (const { collection } of pages) {
    const key = normalizeContentSearch(collection);
    if (key && !collections.has(key)) collections.set(key, collection);
  }
  return [...collections].sort(([, a], [, b]) => a.localeCompare(b, "es-MX"));
}
