alter table public.catalog_templates
  add column if not exists excluded_product_codes text[] not null default '{}';
