"use client";

import styles from "../admin.module.scss";
import type { SiteBlock } from "@/types/site-content";

type Props = {
  block: SiteBlock;
  onChange: (block: SiteBlock) => void;
  openImagePicker: (choose: (url: string) => void) => void;
};

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
};

function TextField({ label, value, onChange, multiline, placeholder }: TextFieldProps) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {multiline ? (
        <textarea value={value} rows={4} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

export default function BlockFields({ block, onChange, openImagePicker }: Props) {
  switch (block.type) {
    case "hero":
      return (
        <>
          <TextField label="Título (H1)" value={block.heading} onChange={(heading) => onChange({ ...block, heading })} />
          <TextField label="Subtítulo" value={block.subheading} onChange={(subheading) => onChange({ ...block, subheading })} />
          <TextField label="Imagen (URL)" value={block.image} onChange={(image) => onChange({ ...block, image })} />
          <button type="button" className={styles.secondaryButton} onClick={() => openImagePicker((image) => onChange({ ...block, image }))}>
            Elegir de Cloudinary
          </button>
          <TextField label="Texto del botón" value={block.ctaLabel} onChange={(ctaLabel) => onChange({ ...block, ctaLabel })} />
          <TextField label="Enlace del botón" value={block.ctaHref} placeholder="/productos" onChange={(ctaHref) => onChange({ ...block, ctaHref })} />
        </>
      );
    case "rich_text":
      return (
        <>
          <TextField label="Título" value={block.heading} onChange={(heading) => onChange({ ...block, heading })} />
          <TextField label="Texto" multiline value={block.body} onChange={(body) => onChange({ ...block, body })} />
        </>
      );
    case "image_text":
      return (
        <>
          <TextField label="Título" value={block.heading} onChange={(heading) => onChange({ ...block, heading })} />
          <TextField label="Texto" multiline value={block.body} onChange={(body) => onChange({ ...block, body })} />
          <TextField label="Imagen (URL)" value={block.image} onChange={(image) => onChange({ ...block, image })} />
          <button type="button" className={styles.secondaryButton} onClick={() => openImagePicker((image) => onChange({ ...block, image }))}>
            Elegir de Cloudinary
          </button>
          <TextField label="Texto alternativo (SEO)" value={block.imageAlt} onChange={(imageAlt) => onChange({ ...block, imageAlt })} />
          <label className={styles.field}>
            <span>Posición de la imagen</span>
            <select
              value={block.imagePosition}
              onChange={(event) => onChange({ ...block, imagePosition: event.target.value === "right" ? "right" : "left" })}
            >
              <option value="left">Izquierda</option>
              <option value="right">Derecha</option>
            </select>
          </label>
        </>
      );
    case "product_grid":
      return (
        <>
          <TextField label="Título" value={block.heading} onChange={(heading) => onChange({ ...block, heading })} />
          <label className={styles.field}>
            <span>Origen</span>
            <select
              value={block.source}
              onChange={(event) => onChange({ ...block, source: event.target.value as typeof block.source })}
            >
              <option value="featured">Destacados</option>
              <option value="category">Categoría</option>
              <option value="series">Serie</option>
              <option value="manual">Códigos manuales</option>
            </select>
          </label>
          {block.source !== "featured" ? (
            <TextField
              label={block.source === "manual" ? "Códigos (separados por coma)" : "Nombre exacto"}
              value={block.value}
              onChange={(value) => onChange({ ...block, value })}
            />
          ) : null}
          <label className={styles.field}>
            <span>Máximo de productos</span>
            <input
              type="number"
              min={1}
              max={24}
              value={block.limit}
              onChange={(event) => onChange({ ...block, limit: Number(event.target.value) || 8 })}
            />
          </label>
        </>
      );
    case "faq":
      return (
        <>
          <TextField label="Título" value={block.heading} onChange={(heading) => onChange({ ...block, heading })} />
          {block.items.map((item, index) => (
            <div key={index} className={styles.faqItem}>
              <TextField
                label={`Pregunta ${index + 1}`}
                value={item.question}
                onChange={(question) =>
                  onChange({ ...block, items: block.items.map((entry, i) => (i === index ? { ...entry, question } : entry)) })
                }
              />
              <TextField
                label="Respuesta"
                multiline
                value={item.answer}
                onChange={(answer) =>
                  onChange({ ...block, items: block.items.map((entry, i) => (i === index ? { ...entry, answer } : entry)) })
                }
              />
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => onChange({ ...block, items: block.items.filter((_, i) => i !== index) })}
              >
                Quitar pregunta
              </button>
            </div>
          ))}
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => onChange({ ...block, items: [...block.items, { question: "", answer: "" }] })}
          >
            Agregar pregunta
          </button>
        </>
      );
    case "cta":
      return (
        <>
          <TextField label="Título" value={block.heading} onChange={(heading) => onChange({ ...block, heading })} />
          <TextField label="Texto" multiline value={block.body} onChange={(body) => onChange({ ...block, body })} />
          <TextField label="Texto del botón" value={block.ctaLabel} onChange={(ctaLabel) => onChange({ ...block, ctaLabel })} />
          <TextField label="Enlace del botón" value={block.ctaHref} onChange={(ctaHref) => onChange({ ...block, ctaHref })} />
        </>
      );
  }
}
