"use client";

import Link from "next/link";
import styles from "../admin.module.scss";
import { pagePath } from "@/services/site-blocks";
import { useAdminPages } from "./pages-list.logic";

export default function PagesList() {
  const { pages, loading, error, remove } = useAdminPages();

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h1>Páginas del sitio</h1>
        <Link href="/admin/pages/new" className={styles.primaryButton}>
          Nueva página
        </Link>
      </div>

      {error ? <p className={styles.alert}>{error}</p> : null}
      {loading ? <p className={styles.muted}>Cargando…</p> : null}
      {!loading && !error && pages.length === 0 ? (
        <p className={styles.muted}>Aún no hay páginas. Crea la primera con el slug «inicio» para la portada.</p>
      ) : null}

      <ul className={styles.list}>
        {pages.map((page) => (
          <li key={page.id} className={styles.listItem}>
            <div>
              <Link href={`/admin/pages/${page.id}`} className={styles.itemTitle}>
                {page.title}
              </Link>
              <p className={styles.muted}>
                {pagePath(page.slug)} ·{" "}
                <span className={page.status === "published" ? styles.badgeOn : styles.badgeOff}>
                  {page.status === "published" ? "Publicada" : "Borrador"}
                </span>
              </p>
            </div>
            <button
              type="button"
              className={styles.dangerButton}
              onClick={() => {
                if (window.confirm(`¿Eliminar «${page.title}»?`)) void remove(page.id);
              }}
            >
              Eliminar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
