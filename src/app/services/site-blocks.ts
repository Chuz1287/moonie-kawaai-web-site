import {
  HOME_PAGE_SLUG,
  SITE_COLLECTION_MAX_LENGTH,
  type SiteBlock,
  type SiteBlockType,
  type SitePageInput,
} from "@/types/site-content";

const MAX_BLOCKS = 40;
const MAX_FAQ_ITEMS = 30;

export function slugifyPage(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function createBlockId(): string {
  return `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyBlock(type: SiteBlockType): SiteBlock {
  const id = createBlockId();
  switch (type) {
    case "hero":
      return { id, type, heading: "", subheading: "", image: "", ctaLabel: "", ctaHref: "" };
    case "rich_text":
      return { id, type, heading: "", body: "" };
    case "image_text":
      return { id, type, heading: "", body: "", image: "", imageAlt: "", imagePosition: "left" };
    case "product_grid":
      return { id, type, heading: "", source: "featured", value: "", limit: 8 };
    case "faq":
      return { id, type, heading: "Preguntas frecuentes", items: [{ question: "", answer: "" }] };
    case "cta":
      return { id, type, heading: "", body: "", ctaLabel: "", ctaHref: "" };
  }
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function link(value: unknown): string {
  const href = text(value, 300);
  // Solo rutas internas o URLs http(s); evita javascript: y similares.
  return href === "" || href.startsWith("/") || /^https?:\/\//i.test(href) ? href : "";
}

function imageUrl(value: unknown): string {
  const url = typeof value === "string" ? value.trim() : "";
  return url.startsWith("/") || /^https?:\/\//i.test(url) ? url : "";
}

function sanitizeBlock(raw: unknown): SiteBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const block = raw as Record<string, unknown>;
  const id = text(block.id, 60) || createBlockId();

  switch (block.type) {
    case "hero":
      return {
        id,
        type: "hero",
        heading: text(block.heading, 160),
        subheading: text(block.subheading, 300),
        image: imageUrl(block.image),
        ctaLabel: text(block.ctaLabel, 60),
        ctaHref: link(block.ctaHref),
      };
    case "rich_text":
      return { id, type: "rich_text", heading: text(block.heading, 160), body: text(block.body, 10000) };
    case "image_text":
      return {
        id,
        type: "image_text",
        heading: text(block.heading, 160),
        body: text(block.body, 5000),
        image: imageUrl(block.image),
        imageAlt: text(block.imageAlt, 160),
        imagePosition: block.imagePosition === "right" ? "right" : "left",
      };
    case "product_grid": {
      const source = ["category", "series", "featured", "manual"].includes(String(block.source))
        ? (block.source as "category" | "series" | "featured" | "manual")
        : "featured";
      const limit = Math.min(24, Math.max(1, Math.trunc(Number(block.limit)) || 8));
      return { id, type: "product_grid", heading: text(block.heading, 160), source, value: text(block.value, 500), limit };
    }
    case "faq": {
      const items = Array.isArray(block.items) ? block.items.slice(0, MAX_FAQ_ITEMS) : [];
      return {
        id,
        type: "faq",
        heading: text(block.heading, 160),
        items: items
          .map((item) => {
            const entry = (item ?? {}) as Record<string, unknown>;
            return { question: text(entry.question, 300), answer: text(entry.answer, 2000) };
          })
          .filter((item) => item.question && item.answer),
      };
    }
    case "cta":
      return {
        id,
        type: "cta",
        heading: text(block.heading, 160),
        body: text(block.body, 600),
        ctaLabel: text(block.ctaLabel, 60),
        ctaHref: link(block.ctaHref),
      };
    default:
      return null;
  }
}

export function sanitizeBlocks(raw: unknown): SiteBlock[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, MAX_BLOCKS)
    .map(sanitizeBlock)
    .filter((block): block is SiteBlock => block !== null);
}

export type PageValidation =
  | { ok: true; value: SitePageInput }
  | { ok: false; message: string };

export function validatePageInput(raw: unknown): PageValidation {
  const body = (raw ?? {}) as Record<string, unknown>;
  const title = text(body.title, 160);
  const slug = slugifyPage(text(body.slug, 120) || title);
  const collection = typeof body.collection === "string" ? body.collection.trim().replace(/\s+/g, " ") : "";

  if (!title) return { ok: false, message: "El título es obligatorio." };
  if (!slug) return { ok: false, message: "El slug no es válido." };
  if ((body.collection != null && typeof body.collection !== "string") || collection.length > SITE_COLLECTION_MAX_LENGTH) {
    return { ok: false, message: `La colección debe ser un texto de hasta ${SITE_COLLECTION_MAX_LENGTH} caracteres.` };
  }

  return {
    ok: true,
    value: {
      slug,
      title,
      collection,
      seoTitle: text(body.seoTitle, 70),
      seoDescription: text(body.seoDescription, 170),
      ogImage: imageUrl(body.ogImage),
      noindex: body.noindex === true,
      blocks: sanitizeBlocks(body.blocks),
      status: body.status === "published" ? "published" : "draft",
    },
  };
}

export function pagePath(slug: string): string {
  return slug === HOME_PAGE_SLUG ? "/" : `/${slug}`;
}
