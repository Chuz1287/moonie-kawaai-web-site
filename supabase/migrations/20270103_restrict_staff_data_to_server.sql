-- El POS y el CMS acceden a estas tablas desde su API, no desde PostgREST público.
begin;

do $$
declare
  table_name text;
  seq record;
  func record;
begin
  foreach table_name in array array[
    'products', 'sales', 'sale_items', 'events', 'event_expenses',
    'product_categories', 'product_series', 'catalog_templates',
    'catalog_template_prices', 'product_slug_redirects', 'site_pages'
  ]
  loop
    if to_regclass(format('public.%I', table_name)) is null then
      continue;
    end if;

    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('grant select, insert, update, delete on table public.%I to service_role', table_name);

    for seq in
      select n.nspname, s.relname
      from pg_depend d
      join pg_class s on s.oid = d.objid and s.relkind = 'S'
      join pg_namespace n on n.oid = s.relnamespace
      where d.classid = 'pg_class'::regclass
        and d.refclassid = 'pg_class'::regclass
        and d.refobjid = to_regclass(format('public.%I', table_name))
        and d.deptype in ('a', 'i')
    loop
      execute format('revoke all on sequence %I.%I from public, anon, authenticated', seq.nspname, seq.relname);
      execute format('grant usage on sequence %I.%I to service_role', seq.nspname, seq.relname);
    end loop;
  end loop;

  for func in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and p.proname in ('rename_product_option', 'delete_product_option', 'update_sale_with_inventory', 'delete_sale_with_inventory')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', func.signature);
    execute format('grant execute on function %s to service_role', func.signature);
  end loop;
end $$;

notify pgrst, 'reload schema';
commit;
