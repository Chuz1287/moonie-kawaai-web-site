import { createClient } from "@supabase/supabase-js";
import { sanitizeBlocks } from "@/services/site-blocks";
import type { SitePage, SitePageInput, SitePageSummary } from "@/types/site-content";

type Row = {
  id: string;
  slug: string;
  title: string;
  collection: string | null;
  seo_title: string | null;
  seo_description: string | null;
  og_image: string | null;
  noindex: boolean;
  blocks: unknown;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
};

const COLUMNS =
  "id, slug, title, collection, seo_title, seo_description, og_image, noindex, blocks, status, published_at, updated_at";

export type SitePageResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

function getClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function mapRow(row: Row): SitePage {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    collection: row.collection ?? "",
    seoTitle: row.seo_title ?? "",
    seoDescription: row.seo_description ?? "",
    ogImage: row.og_image ?? "",
    noindex: row.noindex,
    blocks: sanitizeBlocks(row.blocks),
    status: row.status,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
  };
}

function toRow(input: SitePageInput, previousPublishedAt: string | null) {
  return {
    slug: input.slug,
    title: input.title,
    collection: input.collection || null,
    seo_title: input.seoTitle || null,
    seo_description: input.seoDescription || null,
    og_image: input.ogImage || null,
    noindex: input.noindex,
    blocks: input.blocks,
    status: input.status,
    published_at:
      input.status === "published" ? previousPublishedAt ?? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

function failure(error: { code?: string; message: string }): { ok: false; status: number; message: string } {
  if (error.code === "23505") {
    return { ok: false, status: 409, message: "Ya existe una página con ese slug." };
  }
  if (error.code === "42P01" || error.code === "PGRST205") {
    return {
      ok: false,
      status: 503,
      message: "Falta la tabla site_pages. Ejecuta supabase/migrations/20261231_add_site_pages.sql.",
    };
  }
  if (error.code === "42501") {
    console.error("Site pages permission denied:", error.message);
    return {
      ok: false,
      status: 503,
      message: "Faltan permisos para site_pages. Ejecuta supabase/migrations/20270101_grant_site_pages_service_role.sql y verifica la llave de servicio.",
    };
  }
  if ((error.code === "42703" || error.code === "PGRST204") && error.message.includes("collection")) {
    return {
      ok: false,
      status: 503,
      message: "Falta la columna de colección. Ejecuta supabase/migrations/20270102_add_site_page_collection.sql.",
    };
  }
  return { ok: false, status: 500, message: error.message };
}

const NOT_CONFIGURED = {
  ok: false as const,
  status: 500,
  message: "Supabase no está configurado (falta SUPABASE_SERVICE_ROLE_KEY).",
};

export async function listSitePages(): Promise<SitePageResult<SitePageSummary[]>> {
  const client = getClient();
  if (!client) return NOT_CONFIGURED;

  const { data, error } = await client
    .from("site_pages")
    .select("id, slug, title, collection, status, updated_at")
    .order("updated_at", { ascending: false });
  if (error) return failure(error);

  return {
    ok: true,
    data: (data ?? []).map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      collection: row.collection ?? "",
      status: row.status,
      updatedAt: row.updated_at,
    })),
  };
}

export async function getSitePageById(id: string): Promise<SitePageResult<SitePage>> {
  const client = getClient();
  if (!client) return NOT_CONFIGURED;

  const { data, error } = await client.from("site_pages").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) return failure(error);
  if (!data) return { ok: false, status: 404, message: "La página no existe." };
  return { ok: true, data: mapRow(data as Row) };
}

export async function getPublishedSitePage(slug: string): Promise<SitePage | null> {
  const client = getClient();
  if (!client) return null;

  const { data, error } = await client
    .from("site_pages")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error || !data) return null;
  return mapRow(data as Row);
}

export async function createSitePage(input: SitePageInput): Promise<SitePageResult<SitePage>> {
  const client = getClient();
  if (!client) return NOT_CONFIGURED;

  const { data, error } = await client
    .from("site_pages")
    .insert(toRow(input, null))
    .select(COLUMNS)
    .single();
  if (error) return failure(error);
  return { ok: true, data: mapRow(data as Row) };
}

export async function updateSitePage(
  id: string,
  input: SitePageInput
): Promise<SitePageResult<SitePage>> {
  const client = getClient();
  if (!client) return NOT_CONFIGURED;

  const current = await client.from("site_pages").select("published_at").eq("id", id).maybeSingle();
  if (current.error) return failure(current.error);
  if (!current.data) return { ok: false, status: 404, message: "La página no existe." };

  const { data, error } = await client
    .from("site_pages")
    .update(toRow(input, current.data.published_at))
    .eq("id", id)
    .select(COLUMNS)
    .single();
  if (error) return failure(error);
  return { ok: true, data: mapRow(data as Row) };
}

export async function deleteSitePage(id: string): Promise<SitePageResult<null>> {
  const client = getClient();
  if (!client) return NOT_CONFIGURED;

  const { error } = await client.from("site_pages").delete().eq("id", id);
  if (error) return failure(error);
  return { ok: true, data: null };
}
