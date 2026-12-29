"use client";

import { useRef, useState } from "react";
import Portal from "@/components/Portal";
import styles from "../admin.module.scss";

type Asset = { public_id: string; secure_url: string };
type AssetPage = { assets: Asset[]; nextCursor?: string };

export function useCloudinaryPicker() {
  const [images, setImages] = useState<AssetPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<{ choose: (url: string) => void } | null>(null);
  const pending = useRef(false);

  async function load(cursor?: string) {
    if (pending.current) return;
    pending.current = true;
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ view: "picker" });
      if (cursor) params.set("cursor", cursor);
      const response = await fetch(`/api/cloudinary/assets?${params}`, { cache: "no-store" });
      const payload: Partial<AssetPage> & { message?: string } = await response.json();
      if (!response.ok || !Array.isArray(payload.assets)) {
        throw new Error(payload.message ?? "No se pudieron cargar las imágenes.");
      }

      const { assets, nextCursor } = payload;
      setImages((previous) => ({
        assets: [...(cursor ? previous?.assets ?? [] : []), ...assets],
        nextCursor,
      }));
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudieron cargar las imágenes.");
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  return {
    images, loading, error, target, load,
    open(choose: (url: string) => void) {
      setTarget({ choose });
      if (!images) void load();
    },
    close() {
      setTarget(null);
    },
  };
}

export default function CloudinaryPicker({ picker }: { picker: ReturnType<typeof useCloudinaryPicker> }) {
  const [search, setSearch] = useState("");
  const { target, images, loading, error } = picker;

  const query = search.trim().toLowerCase();
  const results = images?.assets.filter((asset) => asset.public_id.toLowerCase().includes(query));

  function close() {
    setSearch("");
    picker.close();
  }

  if (!target) return null;

  return (
    <Portal>
      <dialog ref={showPicker} className={styles.mediaDialog} aria-labelledby="cms-media-title" onClose={close}>
        <div className={styles.panelHeader}>
          <h2 id="cms-media-title">Biblioteca de Cloudinary</h2>
          <button type="button" className={styles.secondaryButton} onClick={(event) => event.currentTarget.closest("dialog")?.close()}>Cerrar</button>
        </div>
        <label className={styles.field}>
          Buscar por nombre o carpeta entre las imágenes cargadas
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        {error && <p className={styles.alert} role="alert">{error}</p>}
        {loading && <p role="status">Cargando imágenes…</p>}
        {results?.length === 0 && !loading && <p>No hay imágenes coincidentes en las páginas cargadas.</p>}
        <ul className={styles.mediaGrid}>
          {results?.map(({ public_id, secure_url }) => (
            <li key={public_id}>
              <button type="button" className={styles.mediaChoice} onClick={(event) => {
                target.choose(secure_url);
                event.currentTarget.closest("dialog")?.close();
              }}>
                {/* Cloudinary sirve la imagen directamente; no usamos el optimizador del sitio en el admin. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={secure_url} alt="" loading="lazy" decoding="async" />
                <span>{public_id}</span>
              </button>
            </li>
          ))}
        </ul>
        {(images?.nextCursor || (!images && error)) && (
          <button type="button" className={styles.secondaryButton} disabled={loading}
            onClick={() => void picker.load(images?.nextCursor)}>
            {error ? "Reintentar" : "Cargar más imágenes"}
          </button>
        )}
      </dialog>
    </Portal>
  );
}

function showPicker(dialog: HTMLDialogElement | null) {
  if (dialog && !dialog.open) dialog.showModal();
}
