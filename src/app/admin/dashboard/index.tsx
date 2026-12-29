"use client";

import Link from "next/link";
import styles from "../admin.module.scss";
import { pagePath } from "@/services/site-blocks";
import { useAdminPages } from "../pages-list/pages-list.logic";

const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });

export default function Dashboard() {
  const { pages, loading, error } = useAdminPages();
  const published = pages.filter((page) => page.status === "published").length;
  const stats = [
    { label: "Páginas", value: pages.length },
    { label: "Publicadas", value: published },
    { label: "Borradores", value: pages.length - published },
  ];

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h1>Panel</h1>
        <Link href="/admin/pages/new" className={styles.primaryButton}>
          Nueva página
        </Link>
      </div>

      {error ? <p className={styles.alert}>{error}</p> : null}

      <div className={styles.stats}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.statCard}>
            <strong>{loading ? "…" : stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>

      <h2>Modificadas recientemente</h2>
      {!loading && pages.length === 0 && !error ? (
        <p className={styles.muted}>Aún no hay páginas. Crea la primera con el slug «inicio» para la portada.</p>
      ) : null}
      <ul className={styles.list}>
        {pages.slice(0, 6).map((page) => (
          <li key={page.id} className={styles.listItem}>
            <div>
              <Link href={`/admin/pages/${page.id}`} className={styles.itemTitle}>
                {page.title}
              </Link>
              <p className={styles.muted}>
                {pagePath(page.slug)} · {dateFormat.format(new Date(page.updatedAt))}
              </p>
            </div>
            <span className={page.status === "published" ? styles.badgeOn : styles.badgeOff}>
              {page.status === "published" ? "Publicada" : "Borrador"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
