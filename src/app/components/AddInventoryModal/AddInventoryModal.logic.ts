import type { InventoryItem } from "../InventoryDashboard.logic";

export type InventoryFormValues = Omit<
  InventoryItem,
  "id" | "slug" | "gallery" | "featured" | "coverImage" | "category" | "categories" | "saleMode"
> & {
  saleMode: InventoryItem["saleMode"] | null;
  code: string;
  category: string;
  categories: string[];
  series: string;
};

export interface AddInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: InventoryItem;
  copyingItem?: InventoryItem;
  categoryOptions: string[];
  seriesOptions: string[];
  inventoryItems?: InventoryItem[];
  onSubmit: (item: InventoryFormValues, productId?: string) => Promise<void>;
}

const trailingNumber = /^(.*?)(\d+)$/u;

// Devuelve el siguiente código consecutivo de la serie (o categoría) del artículo copiado.
export function getNextConsecutiveCode(source: InventoryItem, items: InventoryItem[]): string {
  const match = trailingNumber.exec((source.code ?? "").trim());
  if (!match) return "";

  const prefix = match[1];
  const sameGroup = (item: InventoryItem) =>
    source.series
      ? item.series === source.series
      : (item.categories?.[0] ?? item.category) === (source.categories?.[0] ?? source.category);

  let max = 0;
  let width = match[2].length;
  const usedCodes = new Set<string>();
  for (const item of items) {
    const code = (item.code ?? "").trim();
    usedCodes.add(code.toLowerCase());
    const parsed = trailingNumber.exec(code);
    if (!parsed || parsed[1] !== prefix || !sameGroup(item)) continue;
    max = Math.max(max, Number.parseInt(parsed[2], 10));
    width = Math.max(width, parsed[2].length);
  }

  let next = max + 1;
  let candidate = `${prefix}${String(next).padStart(width, "0")}`;
  while (usedCodes.has(candidate.toLowerCase())) {
    next += 1;
    candidate = `${prefix}${String(next).padStart(width, "0")}`;
  }
  return candidate;
}
