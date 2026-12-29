import styles from "../admin.module.scss";
import { SITE_BLOCK_DESCRIPTIONS, SITE_BLOCK_LABELS, type SiteBlockType } from "@/types/site-content";

const types = Object.keys(SITE_BLOCK_LABELS) as SiteBlockType[];

export default function BlockLibraryPage() {
  return (
    <section className={styles.panel}>
      <h1>Biblioteca de bloques</h1>
      <p className={styles.muted}>Bloques disponibles para armar las páginas. Cada uno tiene su componente en el sitio.</p>
      <ul className={styles.list}>
        {types.map((type) => (
          <li key={type} className={styles.listItem}>
            <div>
              <span className={styles.itemTitle}>{SITE_BLOCK_LABELS[type]}</span>
              <p className={styles.muted}>{SITE_BLOCK_DESCRIPTIONS[type]}</p>
            </div>
            <code>{type}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
