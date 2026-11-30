import type { Product } from "@/types/store";

type SortableProduct = Pick<Product, "series" | "code">;

export function compareProductsBySeriesAndCode(first: SortableProduct, second: SortableProduct): number {
  const firstSeries = first.series?.trim() ?? "";
  const secondSeries = second.series?.trim() ?? "";
  if (!firstSeries && secondSeries) return 1;
  if (firstSeries && !secondSeries) return -1;
  const seriesOrder = firstSeries.localeCompare(secondSeries, "es-MX", { sensitivity: "base" });
  if (seriesOrder !== 0) return seriesOrder;

  const firstCode = first.code?.trim() ?? "";
  const secondCode = second.code?.trim() ?? "";
  if (!firstCode && secondCode) return 1;
  if (firstCode && !secondCode) return -1;
  return firstCode.localeCompare(secondCode, "es-MX", { sensitivity: "base", numeric: true });
}
