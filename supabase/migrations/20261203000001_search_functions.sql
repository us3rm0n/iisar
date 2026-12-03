-- Búsqueda de productos y negocios sin distinguir tildes ni mayúsculas.
-- `security invoker`: la RLS sigue siendo la que decide qué se ve.
create extension if not exists unaccent with schema extensions;

-- Texto comparable: espacios colapsados, sin tildes y en minúsculas.
create or replace function public.search_norm(t text) returns text
language sql stable as $$
  select lower(extensions.unaccent(btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'))));
$$;

-- `strpos` compara subcadenas literales: `%` y `_` no son comodines.
-- Un parámetro vacío o nulo no filtra.
create or replace function public.search_products(
  p_q text default '',
  p_provincia uuid default null,
  p_ciudad text default '',
  p_categoria uuid default null
) returns setof public.products_services
language sql stable security invoker set search_path = public, extensions as $$
  select p.*
  from public.products_services p
  join public.businesses b on b.id = p.business_id
  where b.estado = 'activo'
    and (p_provincia is null or b.provincia_id = p_provincia)
    and (p_categoria is null or b.category_id = p_categoria)
    and (search_norm(p_ciudad) = '' or strpos(search_norm(b.ciudad), search_norm(p_ciudad)) > 0)
    and (
      search_norm(p_q) = ''
      or strpos(search_norm(p.nombre), search_norm(p_q)) > 0
      or strpos(search_norm(p.descripcion), search_norm(p_q)) > 0
    )
  order by (strpos(search_norm(p.nombre), search_norm(p_q)) > 0) desc, p.created_at desc
  limit 24;
$$;

create or replace function public.search_businesses(
  p_q text default '',
  p_provincia uuid default null,
  p_ciudad text default '',
  p_categoria uuid default null
) returns setof public.businesses
language sql stable security invoker set search_path = public, extensions as $$
  select b.*
  from public.businesses b
  where b.estado = 'activo'
    and (p_provincia is null or b.provincia_id = p_provincia)
    and (p_categoria is null or b.category_id = p_categoria)
    and (search_norm(p_ciudad) = '' or strpos(search_norm(b.ciudad), search_norm(p_ciudad)) > 0)
    and (
      search_norm(p_q) = ''
      or strpos(search_norm(b.nombre), search_norm(p_q)) > 0
      or strpos(search_norm(b.descripcion), search_norm(p_q)) > 0
      or strpos(search_norm(b.ciudad), search_norm(p_q)) > 0
    )
  order by (strpos(search_norm(b.nombre), search_norm(p_q)) > 0) desc, b.created_at desc
  limit 20;
$$;
