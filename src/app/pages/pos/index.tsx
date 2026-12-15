"use client";

import CartPanel from "@/components/CartPanel";
import ProductGrid from "@/components/ProductGrid";
import { SkeletonCardGrid } from "@/components/Skeleton";
import DashboardHeader from "@/components/DashboardHeader";
import Portal from "@/components/Portal";
import EventPerformancePanel from "@/components/EventPerformancePanel";
import { Search, X } from "lucide-react";
import styles from "./pos.module.scss";
import { usePosDashboard } from "./pos.logic";

export default function PosDashboard() {
  const model = usePosDashboard();

  return (
    <main className={`${styles.scope} min-h-screen text-[var(--foreground)]`}>
      <div className="mx-auto max-w-7xl">
        <header className={styles.header}>
          <DashboardHeader model={model}>
            {model.selectedEvent ? <EventPerformancePanel model={model} /> : null}
          </DashboardHeader>
        </header>

        <div className={styles.workspace}>
          <section className={styles.catalogSection}>
            <div className={styles.searchSection}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              value={model.search}
              onChange={(event) => model.setSearch(event.target.value)}
              placeholder="Buscar por nombre, serie, categoría o código..."
              className={styles.searchInput}
            />
            {model.search && (
              <button
                type="button"
                className={styles.searchClearButton}
                onClick={() => model.setSearch("")}
                aria-label="Borrar búsqueda"
                title="Borrar búsqueda"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
            </div>
            <div className={styles.catalogHeader}>
              <h2 className={styles.catalogTitle}>Catálogo</h2>
              <span className={styles.catalogStatus}>
                {model.search.trim()
                  ? `${model.filteredProducts.length} resultados`
                  : "Vista rápida"}
              </span>
            </div>
            {model.isLoadingProducts ? (
              <SkeletonCardGrid count={6} />
            ) : (
              <div className="app-enter">
                <ProductGrid
                  products={model.filteredProducts}
                  onAdd={model.handleAddToCart}
                />
              </div>
            )}
          </section>

          <aside className={styles.cartColumn}>
            <CartPanel
              cart={model.cart}
              products={model.productCatalog}
              onChangeQuantity={model.handleChangeQuantity}
              onChangePrice={model.handleChangePrice}
              onChangeNote={model.handleChangeNote}
              onRemove={model.handleRemove}
              onCheckout={model.handleCheckout}
              isCheckingOut={model.isCheckingOut}
              subtotal={model.totals.subtotal}
              tax={model.totals.tax}
              total={model.totals.total}
              payment={model.payment}
              onChangePayment={model.setPayment}
              paymentFee={model.paymentFee}
            />
          </aside>

          <div className="lg:hidden">
          {model.hasCartItems && !model.isCartOpen && (
            <CartPanel
              cart={model.cart}
              products={model.productCatalog}
              onChangeQuantity={model.handleChangeQuantity}
              onChangePrice={model.handleChangePrice}
              onChangeNote={model.handleChangeNote}
              onRemove={model.handleRemove}
              onCheckout={model.handleCheckout}
              isCheckingOut={model.isCheckingOut}
              onOpen={() => model.setIsCartOpen(true)}
              payment={model.payment}
              onChangePayment={model.setPayment}
              paymentFee={model.paymentFee}
              subtotal={model.totals.subtotal}
              tax={model.totals.tax}
              total={model.totals.total}
            />
          )}
          </div>
        </div>

        {model.hasCartItems && model.isCartOpen && (
          <Portal>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
              <div className="w-full max-w-2xl">
                <CartPanel
                  cart={model.cart}
                  products={model.productCatalog}
                  onChangeQuantity={model.handleChangeQuantity}
                  onChangePrice={model.handleChangePrice}
                  onChangeNote={model.handleChangeNote}
                  onRemove={model.handleRemove}
                  onCheckout={model.handleCheckout}
                  isCheckingOut={model.isCheckingOut}
                  onClose={() => model.setIsCartOpen(false)}
                  subtotal={model.totals.subtotal}
                  tax={model.totals.tax}
                  total={model.totals.total}
                  payment={model.payment}
                  onChangePayment={model.setPayment}
                  paymentFee={model.paymentFee}
                />
              </div>
            </div>
          </Portal>
        )}

      </div>
    </main>
  );
}
