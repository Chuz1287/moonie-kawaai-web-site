"use client";

import { useState } from "react";
import styles from "../admin.module.scss";
import { SITE_BLOCK_DESCRIPTIONS, SITE_BLOCK_LABELS, type SiteBlockType } from "@/types/site-content";
import { normalizeContentSearch } from "../content-search";

const groups = ["Contenido editorial", "Catálogo", "Conversión"] as const;
const groupByType: Record<SiteBlockType, (typeof groups)[number]> = {
  hero: "Contenido editorial",
  rich_text: "Contenido editorial",
  image_text: "Contenido editorial",
  faq: "Contenido editorial",
  product_grid: "Catálogo",
  cta: "Conversión",
};
const types = Object.keys(groupByType) as SiteBlockType[];

export default function BlockLibraryPage() {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const query = normalizeContentSearch(search);
  const matches = types.filter((type) =>
    (group === "all" || group === groupByType[type]) &&
    [type, SITE_BLOCK_LABELS[type], SITE_BLOCK_DESCRIPTIONS[type]].some((value) => normalizeContentSearch(value).includes(query))
  );

  return (
    <section className={styles.panel}>
      <h1>Biblioteca de bloques</h1>
      <p className={styles.muted}>Tipos de bloque disponibles en el editor de páginas.</p>
      <div className={styles.contentFilters}>
        <label className={styles.field}>
          <span>Buscar bloques</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span>Grupo</span>
          <select value={group} onChange={(event) => setGroup(event.target.value)}>
            <option value="all">Todos los grupos</option>
            {groups.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <p className={styles.muted} role="status">
        {matches.length === 0 ? "No hay bloques que coincidan con los filtros." : `${matches.length} de ${types.length} bloques`}
      </p>
      {groups.map((name) => {
        const rows = matches.filter((type) => groupByType[type] === name);
        if (rows.length === 0) return null;

        return (
          <div key={name} className={styles.contentTable} tabIndex={0} role="region" aria-label={name}>
            <table>
              <caption>{name} ({rows.length})</caption>
              <thead>
                <tr><th scope="col">Nombre</th><th scope="col">Tipo</th><th scope="col">Descripción</th></tr>
              </thead>
              <tbody>
                {rows.map((type) => (
                  <tr key={type}>
                    <th scope="row">{SITE_BLOCK_LABELS[type]}</th>
                    <td><code>{type}</code></td>
                    <td>{SITE_BLOCK_DESCRIPTIONS[type]}</td>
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
