-- CMS propio: páginas del sitio público con bloques de contenido.
-- Ejecutar manualmente en el SQL Editor de Supabase.
create table if not exists public.site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  seo_title text,
  seo_description text,
  og_image text,
  noindex boolean not null default false,
  blocks jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists site_pages_slug_unique on public.site_pages (slug);

-- Solo se accede con la service-role key desde las rutas API.
alter table public.site_pages enable row level security;

notify pgrst, 'reload schema';
