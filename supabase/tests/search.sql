-- Prueba de las funciones de búsqueda. No deja datos: todo se deshace al final.
-- Run: docker exec -i supabase_db_iisar psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/search.sql
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'zz-a@example.test'),
  ('00000000-0000-4000-8000-0000000000b1', 'zz-b@example.test');

insert into public.businesses (id, owner_id, category_id, provincia_id, slug, nombre, ciudad, estado) values
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a1',
   (select id from public.categories where slug = 'gastronomia'),
   (select id from public.provincias where slug = 'manabi'),
   'zz-fonda', 'Zz Fonda', 'Zzmantá', 'activo'),
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000b1',
   null, null, 'zz-oculto', 'Zzcafé Oculto', null, 'pausado');

insert into public.products_services (business_id, tipo, nombre, descripcion, created_at) values
  ('00000000-0000-4000-8000-0000000000a2', 'producto', 'Zzcafé de altura', null, '2026-01-01'),
  ('00000000-0000-4000-8000-0000000000a2', 'producto', 'Postre', 'hecho con zzcafe', '2026-02-01'),
  ('00000000-0000-4000-8000-0000000000a2', 'producto', 'Zz100% jugo', null, now()),
  ('00000000-0000-4000-8000-0000000000a2', 'producto', 'Zz1000 jugo', null, now()),
  ('00000000-0000-4000-8000-0000000000b2', 'producto', 'Zzcafé secreto', null, now());

insert into public.products_services (business_id, tipo, nombre)
select '00000000-0000-4000-8000-0000000000a2', 'producto', 'Zzlimite ' || n from generate_series(1, 30) n;

set local role anon;

do $$
begin
  assert (select array_agg(nombre) from search_products('ZZCAFE')) = array['Zzcafé de altura','Postre'];
  assert (select count(*) from search_products('  zzcafe   de  ')) = 1;
  assert (select array_agg(nombre) from search_products('zz100%')) = array['Zz100% jugo'];
  assert (select count(*) from search_products('zz100_')) = 0;
  assert (select count(*) from search_products('zzlimite')) = 24;
  assert (select count(*) from search_products('zzcafe', p_ciudad => 'zzmanta')) = 2;
  assert (select count(*) from search_products('zzcafe', p_provincia => (select id from provincias where slug = 'manabi'))) = 2;
  assert (select count(*) from search_products('zzcafe', p_provincia => (select id from provincias where slug = 'pichincha'))) = 0;
  assert (select count(*) from search_products('zzcafe', p_categoria => (select id from categories where slug = 'salud'))) = 0;
  assert (select array_agg(nombre) from search_businesses('zz fonda')) = array['Zz Fonda'];
  assert (select count(*) from search_businesses('zzmanta')) = 1;
  assert (select count(*) from search_businesses('zzcafe')) = 0;
end $$;

rollback;
