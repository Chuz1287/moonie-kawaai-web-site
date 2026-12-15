"use client";

import type { ReactNode } from "react";
import { ArrowUp } from "lucide-react";
import { useScrollToTop } from "./ScrollToTop.logic";
import styles from "./ScrollToTop.module.scss";

// Contenedor con scroll de toda la app; muestra un botón para volver al inicio al bajar.
export default function ScrollToTop({ children }: { children: ReactNode }) {
  const { setContainer, isVisible, handleScroll, scrollToTop } = useScrollToTop();

  return (
    <div
      ref={setContainer}
      onScroll={handleScroll}
      className="flex-1 min-w-0 overflow-auto pb-20 md:pb-0"
    >
      {children}
      <button
        type="button"
        onClick={scrollToTop}
        className={`${styles.button} ${isVisible ? styles.visible : ""}`}
        aria-label="Volver al inicio de la página"
        title="Volver arriba"
        tabIndex={isVisible ? 0 : -1}
        aria-hidden={!isVisible}
      >
        <ArrowUp size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
