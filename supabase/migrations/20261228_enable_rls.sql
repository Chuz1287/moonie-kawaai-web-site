-- Activa Row-Level Security en todas las tablas de `public` y cierra el acceso
-- con la llave anon/authenticated. La app solo accede a Supabase desde las rutas
-- API del servidor con SUPABASE_SERVICE_ROLE_KEY (que ignora RLS), por lo que no
-- se crean políticas: sin políticas, anon y authenticated no pueden leer ni escribir.
-- Ejecutar a mano en el SQL Editor de Supabase.

do $$
declare
  t record;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- Las RPC (security definer) también deben ser invocables solo desde el servidor.
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.signature);
    execute format('grant execute on function %s to service_role', f.signature);
  end loop;
end $$;

-- Verificación: todas deben aparecer con rowsecurity = true.
-- select tablename, rowsecurity from pg_tables where schemaname = 'public';
