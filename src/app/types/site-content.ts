export type HeroBlock = {
  id: string;
  type: "hero";
  heading: string;
  subheading: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
};

export type RichTextBlock = {
  id: string;
  type: "rich_text";
  heading: string;
  body: string;
};

export type ImageTextBlock = {
  id: string;
  type: "image_text";
  heading: string;
  body: string;
  image: string;
  imageAlt: string;
  imagePosition: "left" | "right";
};

export type ProductGridBlock = {
  id: string;
  type: "product_grid";
  heading: string;
  source: "category" | "series" | "featured" | "manual";
  // Categoría, serie o códigos de producto separados por coma según `source`.
  value: string;
  limit: number;
};

export type FaqBlock = {
  id: string;
  type: "faq";
  heading: string;
  items: { question: string; answer: string }[];
};

export type CtaBlock = {
  id: string;
  type: "cta";
  heading: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
};

export type SiteBlock =
  | HeroBlock
  | RichTextBlock
  | ImageTextBlock
  | ProductGridBlock
  | FaqBlock
  | CtaBlock;

export type SiteBlockType = SiteBlock["type"];

export type SitePageStatus = "draft" | "published";

export type SitePage = {
  id: string;
  slug: string;
  title: string;
  collection: string;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  noindex: boolean;
  blocks: SiteBlock[];
  status: SitePageStatus;
  publishedAt: string | null;
  updatedAt: string;
};

export type SitePageSummary = Pick<
  SitePage,
  "id" | "slug" | "title" | "collection" | "status" | "updatedAt"
>;

export type SitePageInput = Omit<SitePage, "id" | "publishedAt" | "updatedAt">;

export const SITE_COLLECTION_MAX_LENGTH = 80;

export const SITE_BLOCK_LABELS: Record<SiteBlockType, string> = {
  hero: "Portada (hero)",
  rich_text: "Texto",
  image_text: "Imagen y texto",
  product_grid: "Cuadrícula de productos",
  faq: "Preguntas frecuentes",
  cta: "Llamado a la acción",
};

export const SITE_BLOCK_DESCRIPTIONS: Record<SiteBlockType, string> = {
  hero: "Encabezado principal con título H1, subtítulo, imagen y botón.",
  rich_text: "Título y texto libre, ideal para contenido SEO.",
  image_text: "Imagen junto a un texto, con la imagen a la izquierda o derecha.",
  product_grid: "Productos publicados por categoría, serie, destacados o códigos.",
  faq: "Preguntas y respuestas frecuentes.",
  cta: "Mensaje corto con un botón de acción.",
};

// El slug "inicio" se publica en la raíz "/".
export const HOME_PAGE_SLUG = "inicio";
