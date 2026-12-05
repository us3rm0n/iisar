-- Prueba de la RLS de los pasos de pedido. No deja datos: todo se deshace al final.
-- Run: docker exec -i supabase_db_iisar psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/business-steps.sql
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000e5c1', 'zz-c@example.test'),
  ('00000000-0000-4000-8000-00000000e5d1', 'zz-d@example.test');

insert into public.businesses (id, owner_id, slug, nombre, estado) values
  ('00000000-0000-4000-8000-00000000e5c2', '00000000-0000-4000-8000-00000000e5c1', 'zz-taller', 'Zz Taller', 'activo'),
  ('00000000-0000-4000-8000-00000000e5d2', '00000000-0000-4000-8000-00000000e5d1', 'zz-cerrado', 'Zz Cerrado', 'pausado');

insert into public.business_steps (business_id, titulo, descripcion, orden) values
  ('00000000-0000-4000-8000-00000000e5c2', 'Zz paso visible', 'uno', 1),
  ('00000000-0000-4000-8000-00000000e5d2', 'Zz paso oculto', 'uno', 1);

-- anónimo: solo ve el paso del negocio activo y no escribe
set local role anon;

do $$
begin
  assert (select array_agg(titulo) from business_steps where titulo like 'Zz %') = array['Zz paso visible'];
  begin
    insert into public.business_steps (business_id, titulo, descripcion)
    values ('00000000-0000-4000-8000-00000000e5c2', 'Zz anon', 'x');
    raise exception 'anon pudo insertar un paso';
  exception when insufficient_privilege then null;
  end;
end $$;

-- dueño sin suscripción: no escribe
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000e5c1","role":"authenticated"}';

do $$
begin
  assert auth.uid() = '00000000-0000-4000-8000-00000000e5c1';
  begin
    insert into public.business_steps (business_id, titulo, descripcion)
    values ('00000000-0000-4000-8000-00000000e5c2', 'Zz sin pago', 'x');
    raise exception 'el dueño sin suscripción pudo insertar un paso';
  exception when insufficient_privilege then null;
  end;
end $$;

-- dueño con suscripción vigente: escribe
reset role;

insert into public.subscriptions (business_id, type, total, medio_pago, status) values
  ('00000000-0000-4000-8000-00000000e5c2', 'mensual', 0, 'transferencia', 'aprobada');

set local role authenticated;

do $$
begin
  insert into public.business_steps (business_id, titulo, descripcion)
  values ('00000000-0000-4000-8000-00000000e5c2', 'Zz con pago', 'x');
  assert (select count(*) from business_steps where titulo = 'Zz con pago') = 1;
end $$;

rollback;
