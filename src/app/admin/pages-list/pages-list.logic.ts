"use client";

import { useCallback, useEffect, useState } from "react";
import type { SitePageSummary } from "@/types/site-content";

export function useAdminPages() {
  const [pages, setPages] = useState<SitePageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/site-pages", { cache: "no-store" });
      const payload = (await response.json()) as { pages?: SitePageSummary[]; message?: string };
      if (!response.ok) throw new Error(payload.message ?? "No se pudieron cargar las páginas.");
      setPages(payload.pages ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las páginas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const remove = useCallback(
    async (id: string) => {
      const response = await fetch(`/api/site-pages/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { message?: string };
        setError(payload.message ?? "No se pudo eliminar la página.");
        return;
      }
      await load();
    },
    [load]
  );

  return { pages, loading, error, remove };
}
