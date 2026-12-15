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
      const draft = value.trim();
      if (/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(draft)) {
        const price = Number(draft);
        if (Number.isFinite(price)) {
          onChangePrice(productId, price);
        }
      }
    },
    clearDraft,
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
