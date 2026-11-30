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
  onSubmit: (item: InventoryFormValues, productId?: string) => Promise<void>;
}
