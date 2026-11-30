"use client";

import type { ProductCardProps } from "./ProductCard.logic";
import styles from "./ProductCard.module.scss";

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <div className={styles.scope}>
      <img
        src={product.image}
        alt={product.name}
        className={styles.image}
      />
      <div className={styles.content}>
        <p className={styles.category}>
          {(product.categories ?? [product.category]).join(" · ")}
        </p>
        <h3 className={styles.name}>{product.name}</h3>
        {product.saleMode && (
          <p className={styles.saleMode}>
            {product.saleMode === "piece" ? "Venta por pieza" : "Set completo"}
          </p>
        )}
        <p className={styles.description}>{product.shortDescription}</p>
        {product.saleMode === "piece" && (
          <p className={styles.saleNote}>El precio es por una pieza, no por todas las opciones de la foto.</p>
        )}
        <div className={styles.footer}>
          <span className={styles.price}>
            ${product.price.toFixed(2)}{product.saleMode === "piece" ? " c/u" : product.saleMode === "set" ? " por set" : ""}
          </span>
          <span className={styles.stock}>Stock: {product.stock}</span>
        </div>
      </div>
    </div>
  );
}
