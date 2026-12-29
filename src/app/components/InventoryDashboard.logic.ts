import { useMemo } from "react";
import { useEffect, useState } from "react";
import type { Product } from "@/types/store";
import type { InventoryFormValues } from "./AddInventoryModal/AddInventoryModal.logic";
import { compareProductsBySeriesAndCode } from "@/lib/product-order";

export interface InventoryItem extends Product {}

export interface InventorySummary {
  totalInventoryCost: number;
  totalSaleValue: number;
  grossProfit: number;
  grossMarginPercent: number;
  markupPercent: number;
  markupExcessPercent: number;
  markupExcessValue: number;
}

export interface InventoryDashboardModel {
  items: InventoryItem[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  showOutOfStock: boolean;
  setShowOutOfStock: (show: boolean) => void;
  totalProductCount: number;
  inStockCount: number;
  outOfStockCount: number;
  refreshInventory: () => Promise<void>;
  handleAddStock: (productId: string, quantity: number) => Promise<void>;
  handleRemoveItem: (productId: string) => Promise<void>;
  handleAddItem: (item: InventoryFormValues) => Promise<void>;
  handleEditItem: (productId: string, item: InventoryFormValues) => Promise<void>;
  filteredItems: InventoryItem[];
  inventorySummary: InventorySummary;
}

export function useInventoryDashboard(): InventoryDashboardModel {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showOutOfStock, setShowOutOfStock] = useState(false);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/products", { cache: "no-store" });
      const result = (await response.json()) as {
        products?: InventoryItem[];
        message?: string;
      };
      if (!response.ok || !Array.isArray(result.products)) {
        throw new Error(result.message ?? "No se pudo actualizar el inventario.");
      }
      setItems(result.products);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error fetching inventory";
      setError(message);
      console.error("Inventory fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchInventory();
    window.addEventListener("cloudinary-assets-updated", fetchInventory);
    return () =>
      window.removeEventListener("cloudinary-assets-updated", fetchInventory);
  }, []);

  const handleAddStock = async (productId: string, quantity: number) => {
    try {
      const item = items.find((i) => i.id === productId);
      if (!item) throw new Error("Product not found");

      const newStock = (item.stock || 0) + quantity;
      if (newStock < 0) throw new Error("Stock cannot be negative");

      const response = await fetch("/api/products/stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: newStock, operation: "set" }),
      });
      const result = (await response.json()) as { ok?: boolean; message?: string };
      if (!response.ok || !result.ok) {
        throw new Error(result.message ?? "No se pudo actualizar el stock.");
      }

      setItems((prev) =>
        prev.map((i) => (i.id === productId ? { ...i, stock: newStock } : i))
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error adding stock";
      setError(message);
      console.error("Add stock error:", err);
    }
  };

  const handleRemoveItem = async (productId: string) => {
    try {
      const response = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const result = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(result.message ?? "No se pudo eliminar el producto.");
      }

      setItems((prev) => prev.filter((i) => i.id !== productId));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error deleting product";
      setError(message);
      console.error("Delete error:", err);
    }
  };

  const handleAddItem = async (item: InventoryFormValues) => {
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const result = (await response.json()) as {
        message?: string;
        product?: InventoryItem;
      };

      if (!response.ok || !result.product) {
        throw new Error(result.message ?? "No se pudo agregar el producto.");
      }

      const createdProduct = result.product;
      setItems((prev) => [...prev, createdProduct]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error adding product";
      setError(message);
      console.error("Add product error:", err);
      throw err;
    }
  };

  const handleEditItem = async (productId: string, item: InventoryFormValues) => {
    try {
      const response = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const result = (await response.json()) as {
        message?: string;
        product?: InventoryItem;
      };

      if (!response.ok || !result.product) {
        throw new Error(result.message ?? "No se pudo actualizar el producto.");
      }

      const updatedProduct = result.product;
      setItems((previous) =>
        previous.map((product) => product.id === productId ? updatedProduct : product)
      );
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al actualizar el producto.";
      setError(message);
      console.error("Update product error:", err);
      throw err;
    }
  };

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("es-MX");
    return items.filter((item) => {
      const matchesSearch = !query || (
        item.name.toLowerCase().includes(query) ||
        item.slug.toLowerCase().includes(query) ||
        (item.categories ?? [item.category]).some((category) => category.toLocaleLowerCase("es-MX").includes(query)) ||
        (item.series?.toLowerCase().includes(query) ?? false)
      );
      const matchesStockView = showOutOfStock ? item.stock <= 0 : item.stock > 0;
      return matchesSearch && matchesStockView;
    }).sort(compareProductsBySeriesAndCode);
  }, [items, searchQuery, showOutOfStock]);

  const totalProductCount = items.length;
  const inStockCount = useMemo(
    () => items.filter((item) => item.stock > 0).length,
    [items]
  );
  const outOfStockCount = useMemo(
    () => items.filter((item) => item.stock <= 0).length,
    [items]
  );

  const inventorySummary = useMemo(() => {
    const totalInventoryCost = items.reduce((sum, item) => {
      const cost = item.cost ?? item.price * 0.7;
      return sum + cost * (item.stock || 0);
    }, 0);

    const totalSaleValue = items.reduce((sum, item) => {
      return sum + item.price * (item.stock || 0);
    }, 0);

    const grossProfit = totalSaleValue - totalInventoryCost;
    const grossMarginPercent = totalSaleValue > 0 ? (grossProfit / totalSaleValue) * 100 : 0;
    const markupPercent = totalInventoryCost > 0 ? (grossProfit / totalInventoryCost) * 100 : 0;

    return {
      totalInventoryCost,
      totalSaleValue,
      grossProfit,
      grossMarginPercent,
      markupPercent,
      markupExcessPercent: Math.max(0, markupPercent - 100),
      markupExcessValue: Math.max(0, grossProfit - totalInventoryCost),
    };
  }, [items]);

  return {
    items,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    showOutOfStock,
    setShowOutOfStock,
    totalProductCount,
    inStockCount,
    outOfStockCount,
    refreshInventory: fetchInventory,
    handleAddStock,
    handleRemoveItem,
    handleAddItem,
    handleEditItem,
    filteredItems,
    inventorySummary,
  };
}
