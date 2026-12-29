-- Clasificación editorial; no modifica las URLs ni las páginas existentes.
begin;

alter table public.site_pages
  add column if not exists collection text
    check (collection is null or char_length(btrim(collection)) between 1 and 80);

notify pgrst, 'reload schema';

commit;
