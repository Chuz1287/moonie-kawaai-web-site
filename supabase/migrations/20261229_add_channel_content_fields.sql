-- Campos para publicaciones por canal y sitio web.
-- Ejecutar manualmente en el SQL Editor de Supabase.
alter table public.products
  add column if not exists titulo_tiktok text,
  add column if not exists titulo_sitio_web text,
  add column if not exists slug text,
  add column if not exists url_amigable text,
  add column if not exists descripcion_tiktok text,
  add column if not exists descripcion_ml text,
  add column if not exists descripcion_sitio_web text;

create index if not exists products_slug_idx on public.products (slug);
