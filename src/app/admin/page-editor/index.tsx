"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Settings2, Trash2 } from "lucide-react";
import styles from "../admin.module.scss";
import { pagePath } from "@/services/site-blocks";
import { SITE_BLOCK_LABELS, SITE_COLLECTION_MAX_LENGTH, type SiteBlockType } from "@/types/site-content";
import { pageCollections } from "../content-search";
import { useAdminPages } from "../pages-list/pages-list.logic";
import BlockFields from "./BlockFields";
import CloudinaryPicker, { useCloudinaryPicker } from "./CloudinaryPicker";
import { usePageEditor } from "./page-editor.logic";

const BLOCK_TYPES = Object.keys(SITE_BLOCK_LABELS) as SiteBlockType[];
const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });

export default function PageEditor({ id }: { id: string }) {
  const editor = usePageEditor(id);
  const picker = useCloudinaryPicker();
  const { pages, error: collectionsError } = useAdminPages();
  const collections = pageCollections(pages);
  const { page, meta, selected } = editor;
  const selectedBlock = page.blocks.find((block) => block.id === selected);

  if (editor.loading) return <p className={styles.muted}>Cargando…</p>;
  if (!editor.isNew && !meta) return <p className={styles.alert} role="alert">{editor.error}</p>;

  return (
    <div className={styles.editor}>
      <div className={styles.editorHeader}>
        <div>
          <Link href="/admin/pages" className={styles.linkButton}>
            ← Páginas
          </Link>
          <h1>{editor.isNew ? "Nueva página" : page.title || "Editar página"}</h1>
        </div>
        <span className={page.status === "published" ? styles.badgeOn : styles.badgeOff}>
          {page.status === "published" ? "Publicada" : "Borrador"}
        </span>
      </div>

      {editor.error ? <p className={styles.alert}>{editor.error}</p> : null}
      {editor.notice ? <p className={styles.success}>{editor.notice}</p> : null}

      <div className={styles.editorGrid}>
        <aside className={styles.outline} aria-label="Estructura de la página">
          <button
            type="button"
            className={selected === "settings" ? styles.outlineActive : styles.outlineItem}
            onClick={() => editor.setSelected("settings")}
          >
            <Settings2 size={16} aria-hidden="true" /> General y SEO
          </button>

          <p className={styles.outlineTitle}>Bloques</p>
          {page.blocks.map((block, index) => (
            <div key={block.id} className={styles.outlineRow}>
              <button
                type="button"
                className={selected === block.id ? styles.outlineActive : styles.outlineItem}
                onClick={() => editor.setSelected(block.id)}
              >
                {index + 1}. {SITE_BLOCK_LABELS[block.type]}
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Subir bloque"
                disabled={index === 0}
                onClick={() => editor.moveBlock(block.id, -1)}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Bajar bloque"
                disabled={index === page.blocks.length - 1}
                onClick={() => editor.moveBlock(block.id, 1)}
              >
                <ArrowDown size={14} />
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Quitar bloque"
                onClick={() => editor.removeBlock(block.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {page.blocks.length === 0 ? <p className={styles.muted}>Aún no hay bloques.</p> : null}

          <p className={styles.outlineTitle}>Agregar bloque</p>
          {BLOCK_TYPES.map((type) => (
            <button key={type} type="button" className={styles.outlineItem} onClick={() => editor.addBlock(type)}>
              + {SITE_BLOCK_LABELS[type]}
            </button>
          ))}
        </aside>

        <section className={styles.editorMain}>
          {selectedBlock ? (
            <fieldset className={styles.group} disabled={editor.saving}>
              <legend>{SITE_BLOCK_LABELS[selectedBlock.type]}</legend>
              <BlockFields block={selectedBlock} onChange={(next) => editor.updateBlock(selectedBlock.id, next)} openImagePicker={picker.open} />
            </fieldset>
          ) : (
            <fieldset className={styles.group} disabled={editor.saving}>
              <legend>General y SEO</legend>
              <label className={styles.field}>
                <span>Título</span>
                <input value={page.title} maxLength={160} onChange={(event) => editor.updateField("title", event.target.value)} />
              </label>
              <label className={styles.field}>
                <span>Colección</span>
                <input list="page-collections" value={page.collection} maxLength={SITE_COLLECTION_MAX_LENGTH}
                  onChange={(event) => editor.updateField("collection", event.target.value)} aria-describedby="page-collection-help" />
                <small id="page-collection-help">Elige una colección o escribe un nombre nuevo. Déjalo vacío si no aplica.</small>
              </label>
              <datalist id="page-collections">
                {collections.map(([key, name]) => <option key={key} value={name} />)}
              </datalist>
              {collectionsError && <p className={styles.alert} role="alert">No se pudieron cargar las colecciones: {collectionsError}</p>}
              <label className={styles.field}>
                <span>Slug (URL: {pagePath(page.slug || "…")})</span>
                <input value={page.slug} maxLength={80} onChange={(event) => editor.updateField("slug", event.target.value)} />
                <small>Usa «inicio» para la portada. Cambiarlo después de publicar rompe los enlaces existentes.</small>
              </label>
              <label className={styles.field}>
                <span>Título SEO ({page.seoTitle.length}/70)</span>
                <input value={page.seoTitle} maxLength={70} onChange={(event) => editor.updateField("seoTitle", event.target.value)} />
              </label>
              <label className={styles.field}>
                <span>Descripción SEO ({page.seoDescription.length}/170)</span>
                <textarea
                  rows={3}
                  value={page.seoDescription}
                  maxLength={170}
                  onChange={(event) => editor.updateField("seoDescription", event.target.value)}
                />
              </label>
              <label className={styles.field}>
                <span>Imagen para compartir (URL)</span>
                <input value={page.ogImage} onChange={(event) => editor.updateField("ogImage", event.target.value)} />
              </label>
              <button type="button" className={styles.secondaryButton} onClick={() => picker.open((url) => editor.updateField("ogImage", url))}>
                Elegir de Cloudinary
              </button>
              <label className={styles.check}>
                <input type="checkbox" checked={page.noindex} onChange={(event) => editor.updateField("noindex", event.target.checked)} />
                No indexar esta página (noindex)
              </label>
            </fieldset>
          )}
        </section>

        <aside className={styles.infoPanel}>
          <p className={styles.outlineTitle}>Información</p>
          <dl className={styles.info}>
            <dt>URL</dt>
            <dd>{pagePath(page.slug || "…")}</dd>
            <dt>Última modificación</dt>
            <dd>{meta ? dateFormat.format(new Date(meta.updatedAt)) : "—"}</dd>
            <dt>Publicada</dt>
            <dd>{meta?.publishedAt ? dateFormat.format(new Date(meta.publishedAt)) : "—"}</dd>
            <dt>Bloques</dt>
            <dd>{page.blocks.length}</dd>
          </dl>
          <button type="button" className={styles.primaryButton} disabled={editor.saving} onClick={() => void editor.save("published")}>
            {editor.saving ? "Guardando…" : page.status === "published" ? "Actualizar publicada" : "Publicar"}
          </button>
          <button type="button" className={styles.secondaryButton} disabled={editor.saving} onClick={() => void editor.save("draft")}>
            {page.status === "published" ? "Despublicar (borrador)" : "Guardar borrador"}
          </button>
        </aside>
      </div>
      <CloudinaryPicker picker={picker} />
    </div>
  );
}
