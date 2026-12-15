import type { CartItem, Product } from "@/types/store";
import type { CardFeeBreakdown, PaymentSelection } from "@/services/card-fees";
import { useState } from "react";

export type CartPanelProps = {
  cart: CartItem[];
  products: Product[];
  onChangeQuantity: (productId: string, quantity: number) => void;
  onChangePrice: (productId: string, unitPrice: number) => void;
  onChangeNote?: (productId: string, note: string) => void;
  onRemove: (productId: string) => void;
  onCheckout: () => void;
  isCheckingOut?: boolean;
  onClose?: () => void;
  onOpen?: () => void;
  subtotal: number;
  tax: number;
  total: number;
  payment?: PaymentSelection;
  onChangePayment?: (payment: PaymentSelection) => void;
  paymentFee?: CardFeeBreakdown;
};

// Hook para manejar cambios de precio temporal antes de confirmar
export function useCartPriceDrafts(onChangePrice: (productId: string, price: number) => void) {
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const clearDraft = (productId: string) => {
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  return {
    priceDrafts,
    // Al enfocar el input se vacía el precio automáticamente
    startDraft: (productId: string) => {
      setPriceDrafts((prev) => ({ ...prev, [productId]: "" }));
    },
    updateDraft: (productId: string, value: string) => {
      setPriceDrafts((prev) => ({ ...prev, [productId]: value }));
    },
    // Si queda vacío o inválido se conserva el precio original
    commitDraft: (productId: string) => {
      const draft = priceDrafts[productId];
      if (draft !== undefined && draft.trim() !== "") {
        const price = parseFloat(draft);
        if (Number.isFinite(price)) {
          onChangePrice(productId, price);
        }
      }
      clearDraft(productId);
    },
    clearDraft: (productId: string) => {
      setPriceDrafts((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    },
  };
}

export const formatCartCurrency = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));

export const formatCartPriceInput = (value: number | string) => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return Number.isFinite(num) ? num.toFixed(2) : "0.00";
};
