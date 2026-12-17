-- Cierra dos huecos de permisos.
-- 1. Un usuario podía hacerse webmaster: la política de profiles no limitaba columnas.
-- 2. Un dueño podía crear una suscripción de prueba con fechas a su gusto (vigente para siempre).

-- Con las columnas limitadas, `role` solo cambia desde Studio o con service_role.
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- Quien no es webmaster no elige las fechas: siempre se calculan según el tipo.
-- auth.uid() nulo = Studio, migraciones y seeds, que sí pueden fijarlas.
create or replace function public.handle_subscription_dates() returns trigger as $$
declare
  v_interval interval;
  v_grace interval;
begin
  if auth.uid() is not null and not public.is_webmaster() then
    new.fecha_creacion := now();
    new.fecha_vencimiento := null;
    new.fecha_maxima := null;
  end if;

  if new.fecha_creacion is null then new.fecha_creacion := now(); end if;

  if new.type = 'prueba' then
    v_interval := interval '7 days';
    v_grace := interval '0 days';
  elsif new.type = 'mensual' then
    v_interval := interval '1 month';
    v_grace := interval '7 days';
  elsif new.type = 'semestral' then
    v_interval := interval '6 months';
    v_grace := interval '15 days';
  elsif new.type = 'anual' then
    v_interval := interval '1 year';
    v_grace := interval '30 days';
  else
    v_interval := interval '1 month';
    v_grace := interval '7 days';
  end if;

  if tg_op = 'INSERT' then
    if new.fecha_vencimiento is null then
      new.fecha_vencimiento := new.fecha_creacion + v_interval;
    end if;
    if new.fecha_maxima is null then
      new.fecha_maxima := new.fecha_vencimiento + v_grace;
    end if;
  end if;

  return new;
end; $$ language plpgsql;
