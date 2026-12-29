"use client";

import { useState } from "react";
import AddToCartButton from "@/components/common/AddToCartButton";
import ProductGallery from "@/components/common/ProductGallery";
import ProductInfo from "@/components/common/ProductInfo";
import QuantitySelector from "@/components/common/QuantitySelector";
import type { Product } from "@/types/store";

export type PDPPageProps = {
  product: Product | null;
};

export default function PDPPage({ product }: PDPPageProps) {
  const [quantity, setQuantity] = useState(1);

  if (!product) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h1 className="text-3xl font-bold text-zinc-900">Producto no encontrado</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="grid gap-8 md:grid-cols-2">
        <ProductGallery product={product} />
        <div>
          <ProductInfo product={product} />
          <div className="mt-6 space-y-4">
            <QuantitySelector
              quantity={quantity}
              maxStock={product.stock || 0}
              onQuantityChange={setQuantity}
            />
            <AddToCartButton product={product} quantity={quantity} />
          </div>
        </div>
      </div>
    </main>
  );
}
