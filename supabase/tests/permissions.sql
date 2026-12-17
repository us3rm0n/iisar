-- Prueba de permisos: nadie se hace webmaster, fija las fechas de su suscripción ni sube archivos sin límite.
-- No deja datos: todo se deshace al final.
-- Run: docker exec -i supabase_db_iisar psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/permissions.sql
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000f1c1', 'zz-p@example.test');

insert into public.businesses (id, owner_id, slug, nombre, estado) values
  ('00000000-0000-4000-8000-00000000f1c2', '00000000-0000-4000-8000-00000000f1c1', 'zz-permisos', 'Zz Permisos', 'activo');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000f1c1","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_fin timestamptz;
begin
  -- el nombre sí se puede cambiar
  update public.profiles set display_name = 'Zz nombre' where id = '00000000-0000-4000-8000-00000000f1c1';

  -- el rol no
  begin
    update public.profiles set role = 'webmaster' where id = '00000000-0000-4000-8000-00000000f1c1';
    raise exception 'el usuario pudo cambiar su rol';
  exception when insufficient_privilege then null;
  end;
  assert not public.is_webmaster();

  -- la prueba pedida hasta 2099 sale de 7 días
  insert into public.subscriptions (business_id, type, total, medio_pago, status, fecha_vencimiento, fecha_maxima)
  values ('00000000-0000-4000-8000-00000000f1c2', 'prueba', 0, 'prueba', 'aprobada', '2099-01-01', '2099-01-01')
  returning fecha_maxima into v_fin;
  assert v_fin < now() + interval '8 days', 'la prueba conservó la fecha del cliente';
end $$;

-- los buckets limitan tamaño y tipo (se lee como administrador)
reset role;
do $$
begin
  assert (select file_size_limit from storage.buckets where id = 'business-assets') = 2097152;
  assert (select allowed_mime_types from storage.buckets where id = 'business-assets')
    = array['image/jpeg', 'image/png', 'image/webp'];
  assert (select file_size_limit from storage.buckets where id = 'comprobantes') = 5242880;
  assert 'application/pdf' = any (select unnest(allowed_mime_types) from storage.buckets where id = 'comprobantes');
end $$;

rollback;
