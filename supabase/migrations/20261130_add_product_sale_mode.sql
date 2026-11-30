alter table public.products
  add column if not exists sale_mode text
    check (sale_mode in ('piece', 'set'));
