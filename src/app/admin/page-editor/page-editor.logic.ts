"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createEmptyBlock, slugifyPage } from "@/services/site-blocks";
import type { SiteBlock, SiteBlockType, SitePage, SitePageInput } from "@/types/site-content";

const EMPTY_PAGE: SitePageInput = {
  slug: "",
  title: "",
  collection: "",
  seoTitle: "",
  seoDescription: "",
  ogImage: "",
  noindex: false,
  blocks: [],
  status: "draft",
};

function toInput(page: SitePage): SitePageInput {
  return {
    slug: page.slug,
    title: page.title,
    collection: page.collection,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    ogImage: page.ogImage,
    noindex: page.noindex,
    blocks: page.blocks,
    status: page.status,
  };
}

export function usePageEditor(id: string) {
  const router = useRouter();
  const isNew = id === "new";
  const [page, setPage] = useState<SitePageInput>(EMPTY_PAGE);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("settings");
  const [meta, setMeta] = useState<{ updatedAt: string; publishedAt: string | null } | null>(null);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch(`/api/site-pages/${id}`, { cache: "no-store" });
        const payload = (await response.json()) as { page?: SitePage; message?: string };
        if (!response.ok || !payload.page) throw new Error(payload.message ?? "No se pudo cargar la página.");
        if (!cancelled) {
          setPage(toInput(payload.page));
          setMeta({ updatedAt: payload.page.updatedAt, publishedAt: payload.page.publishedAt });
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "No se pudo cargar la página.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  const updateField = useCallback(
    <K extends keyof SitePageInput>(key: K, value: SitePageInput[K]) => {
      setPage((current) => {
        const next = { ...current, [key]: value };
        if (key === "title" && !slugTouched) next.slug = slugifyPage(String(value));
        return next;
      });
      if (key === "slug") setSlugTouched(true);
    },
    [slugTouched]
  );

  const addBlock = useCallback((type: SiteBlockType) => {
    const block = createEmptyBlock(type);
    setPage((current) => ({ ...current, blocks: [...current.blocks, block] }));
    setSelected(block.id);
  }, []);

  const updateBlock = useCallback((blockId: string, block: SiteBlock) => {
    setPage((current) => ({
      ...current,
      blocks: current.blocks.map((item) => (item.id === blockId ? block : item)),
    }));
  }, []);

  const removeBlock = useCallback((blockId: string) => {
    setPage((current) => ({ ...current, blocks: current.blocks.filter((item) => item.id !== blockId) }));
    setSelected((current) => (current === blockId ? "settings" : current));
  }, []);

  const moveBlock = useCallback((blockId: string, direction: -1 | 1) => {
    setPage((current) => {
      const index = current.blocks.findIndex((item) => item.id === blockId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.blocks.length) return current;
      const blocks = [...current.blocks];
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...current, blocks };
    });
  }, []);

  const save = useCallback(
    async (status?: SitePageInput["status"]) => {
      setSaving(true);
      setError(null);
      setNotice(null);

      const body = { ...page, status: status ?? page.status };

      try {
        const response = await fetch(isNew ? "/api/site-pages" : `/api/site-pages/${id}`, {
          method: isNew ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const payload = (await response.json()) as { page?: SitePage; message?: string };
        if (!response.ok || !payload.page) throw new Error(payload.message ?? "No se pudo guardar la página.");

        setPage(toInput(payload.page));
        setMeta({ updatedAt: payload.page.updatedAt, publishedAt: payload.page.publishedAt });
        setNotice(payload.page.status === "published" ? "Página publicada." : "Borrador guardado.");
        if (isNew) router.replace(`/admin/pages/${payload.page.id}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo guardar la página.");
      } finally {
        setSaving(false);
      }
    },
    [id, isNew, page, router]
  );

  return { page, meta, selected, setSelected, isNew, loading, saving, error, notice, updateField, addBlock, updateBlock, removeBlock, moveBlock, save };
}
