-- Permite que la API del CMS administre las páginas sin acceso directo desde el navegador.
begin;

revoke all on table public.site_pages from public, anon, authenticated;
grant select, insert, update, delete on table public.site_pages to service_role;

notify pgrst, 'reload schema';

commit;
