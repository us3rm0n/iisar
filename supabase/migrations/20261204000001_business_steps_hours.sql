-- Página de negocio: pasos para hacer un pedido, horario de atención y
-- condiciones. Todo es opcional: un negocio sin datos no muestra esas bandas.

-- business_steps: título + descripción ("Escríbenos" / "Cuéntanos qué necesitas")
create table public.business_steps (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  titulo text not null,
  descripcion text not null,
  orden int not null default 0
);
create index business_steps_business_idx on public.business_steps (business_id, orden);

alter table public.business_steps enable row level security;

-- select público cuando el negocio está activo (misma convención que ps_select)
create policy "business_steps_select" on public.business_steps for select using (
  exists (select 1 from public.businesses b where b.id = business_id and (b.estado = 'activo' or b.owner_id = auth.uid() or public.is_webmaster()))
);

-- write: owner con suscripción vigente, o webmaster (mismo gating que las otras bandas)
create policy "business_steps_write_gated" on public.business_steps for all using (
  public.is_webmaster() or (
    exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
    and public.has_active_subscription(business_id)
  )
) with check (
  public.is_webmaster() or (
    exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
    and public.has_active_subscription(business_id)
  )
);

-- Texto libre, una línea por renglón.
alter table public.businesses
  add column if not exists horario text,
  add column if not exists condiciones text;
