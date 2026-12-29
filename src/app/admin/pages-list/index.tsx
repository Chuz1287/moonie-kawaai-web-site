"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "../admin.module.scss";
import { pagePath } from "@/services/site-blocks";
import { normalizeContentSearch, pageCollections } from "../content-search";
import { useAdminPages } from "./pages-list.logic";

const groups = [
  { status: "published", title: "Publicadas", badge: "Publicada" },
  { status: "draft", title: "Borradores", badge: "Borrador" },
] as const;
const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" });

export default function PagesList() {
  const { pages, loading, error, remove } = useAdminPages();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [collection, setCollection] = useState("all");
  const collections = pageCollections(pages);
  const collectionFilter = collection.startsWith("name:") &&
    !collections.some(([key]) => `name:${key}` === collection) ? "all" : collection;
  const query = normalizeContentSearch(search);
  const matchingPages = pages.filter((page) => {
    const key = normalizeContentSearch(page.collection);
    return (status === "all" || status === page.status) &&
      (collectionFilter === "all" || collectionFilter === (key ? `name:${key}` : "none")) &&
      [page.title, page.slug, pagePath(page.slug)].some((value) => normalizeContentSearch(value).includes(query));
  });

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h1>Páginas del sitio</h1>
        <Link href="/admin/pages/new" className={styles.primaryButton}>
          Nueva página
        </Link>
      </div>

      <div className={`${styles.contentFilters} ${styles.pageFilters}`}>
        <label className={styles.field}>
          <span>Buscar por título o URL</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span>Colección</span>
          <select value={collectionFilter} onChange={(event) => setCollection(event.target.value)}>
            <option value="all">Todas las colecciones</option>
            <option value="none">Sin colección</option>
            {collections.map(([key, name]) => <option key={key} value={`name:${key}`}>{name}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>Estado</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Todos los estados</option>
            {groups.map((group) => <option key={group.status} value={group.status}>{group.title}</option>)}
          </select>
        </label>
      </div>
      {error ? <p className={styles.alert} role="alert">{error}</p> : null}
      {loading ? <p className={styles.muted} role="status">Cargando…</p> : null}
      {!loading && !error && pages.length === 0 ? (
        <p className={styles.muted}>Aún no hay páginas. Crea la primera con el slug «inicio» para la portada.</p>
      ) : null}

      {!loading && pages.length > 0 && (
        <p className={styles.muted} role="status">
          {matchingPages.length === 0 ? "No hay páginas que coincidan con los filtros." : `${matchingPages.length} de ${pages.length} páginas`}
        </p>
      )}
      {groups.map((group) => {
        const rows = matchingPages.filter((page) => page.status === group.status);
        if (rows.length === 0) return null;

        return (
          <div key={group.status} className={styles.contentTable} tabIndex={0} role="region" aria-label={group.title}>
            <table>
              <caption>{group.title} ({rows.length})</caption>
              <thead>
                <tr><th scope="col">Nombre</th><th scope="col">URL</th><th scope="col">Colección</th><th scope="col">Estado</th><th scope="col">Actualización</th><th scope="col">Acciones</th></tr>
              </thead>
              <tbody>
                {rows.map((page) => (
                  <tr key={page.id}>
                    <th scope="row"><Link href={`/admin/pages/${page.id}`} className={styles.itemTitle}>{page.title}</Link></th>
                    <td>{pagePath(page.slug)}</td>
                    <td>{page.collection || "Sin colección"}</td>
                    <td><span className={group.status === "published" ? styles.badgeOn : styles.badgeOff}>{group.badge}</span></td>
                    <td><time dateTime={page.updatedAt}>{dateFormat.format(new Date(page.updatedAt))}</time></td>
                    <td>
                      <button type="button" className={styles.dangerButton} aria-label={`Eliminar ${page.title}`}
                        onClick={() => { if (window.confirm(`¿Eliminar «${page.title}»?`)) void remove(page.id); }}>
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </section>
  );
}
