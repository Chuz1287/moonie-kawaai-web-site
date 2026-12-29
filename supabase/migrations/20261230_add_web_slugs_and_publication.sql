-- Slugs únicos, publicación web y redirecciones para el sitio público.
-- Ejecutar manualmente en el SQL Editor de Supabase (ya aplicada en producción).
begin;

create or replace function pg_temp.slugify(txt text) returns text language sql as $$
  select btrim(regexp_replace(translate(lower(coalesce(txt, '')), 'áéíóúüñ', 'aeiouun'), '[^a-z0-9]+', '-', 'g'), '-')
$$;

alter table public.products
  add column if not exists titulo_tiktok text,
  add column if not exists titulo_sitio_web text,
  add column if not exists slug text,
  add column if not exists url_amigable text,
  add column if not exists descripcion_tiktok text,
  add column if not exists descripcion_ml text,
  add column if not exists descripcion_sitio_web text,
  add column if not exists publicado_web boolean not null default false;

alter table public.product_categories add column if not exists slug text;
alter table public.product_series add column if not exists slug text;

insert into public.product_series (name)
select distinct btrim(serie) from public.products
where nullif(btrim(serie), '') is not null
on conflict (name) do nothing;

insert into public.product_categories (name)
select distinct btrim(c) from public.products, unnest(categorias) c
where nullif(btrim(c), '') is not null
on conflict (name) do nothing;

update public.product_series
set slug = coalesce(nullif(pg_temp.slugify(name), ''), 'serie-' || substr(md5(name), 1, 8))
where slug is null or slug = '';

update public.product_series s
set slug = s.slug || '-' || substr(md5(s.name), 1, 8)
from (select name, row_number() over (partition by slug order by name) rn from public.product_series) d
where s.name = d.name and d.rn > 1;

update public.product_categories
set slug = coalesce(nullif(pg_temp.slugify(name), ''), 'categoria-' || substr(md5(name), 1, 8))
where slug is null or slug = '';

update public.product_categories c
set slug = c.slug || '-' || substr(md5(c.name), 1, 8)
from (select name, row_number() over (partition by slug order by name) rn from public.product_categories) d
where c.name = d.name and d.rn > 1;

update public.products
set slug = coalesce(
  nullif(pg_temp.slugify(coalesce(nullif(btrim(titulo_sitio_web), ''), concat_ws(' ', personaje, serie, "Altura"))), ''),
  pg_temp.slugify("Codigo"),
  'producto-' || id::text
)
where slug is null or btrim(slug) = '';

update public.products p
set slug = p.slug || '-' || coalesce(nullif(pg_temp.slugify(p."Codigo"), ''), p.id::text)
from (select id, row_number() over (partition by slug order by id) rn from public.products) d
where p.id = d.id and d.rn > 1;

create unique index if not exists products_slug_unique on public.products (slug) where slug is not null;
create unique index if not exists product_series_slug_unique on public.product_series (slug) where slug is not null;
create unique index if not exists product_categories_slug_unique on public.product_categories (slug) where slug is not null;

create table if not exists public.product_slug_redirects (
  old_slug text primary key,
  product_id numeric not null,
  created_at timestamptz not null default now()
);
alter table public.product_slug_redirects enable row level security;

notify pgrst, 'reload schema';

commit;
