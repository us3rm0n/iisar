-- Contenido de la página de Costurería Dianita (antes Dianisport Macas).
-- Reemplaza los textos, el contacto y los colores del negocio.
-- Ejecutar después de la migración 20261204000001_business_steps_hours.sql y de
-- desplegar el código. Se puede repetir: reemplaza cifras, ventajas y pasos, y
-- solo agrega los productos que falten, para no pisar los editados en el panel.
-- Local: docker exec -i supabase_db_iisar psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/data/costureria-dianita.sql

-- Un solo bloque: se aplica completo o no se aplica, también en el editor SQL.
do $$
declare
  v_business_id uuid;
begin
  -- `strict`: si no hay ninguno, o hay más de uno, se detiene sin tocar nada.
  select id into strict v_business_id
  from public.businesses
  where slug in ('dianisport-macas', 'costureria', 'costureria-dianita');

  update public.businesses set
    nombre = 'Costurería Dianita',
    -- Solo cambia la dirección del nombre antiguo; las demás ya están publicadas.
    slug = case slug when 'dianisport-macas' then 'costureria-dianita' else slug end,
    primary_color = '#7e22ce',
    accent_color = '#faf5ff',
    descripcion = 'Confección artesanal de uniformes deportivos personalizados para equipos barriales, instituciones educativas y empresas en Macas y Morona Santiago.',
    mision = 'Costurería Dianita confecciona uniformes deportivos de calidad, combinando técnica artesanal y materiales de alto rendimiento, para satisfacer las necesidades de equipos deportivos, instituciones educativas y empresas, ofreciendo productos personalizados que fortalecen la identidad y el espíritu de equipo de nuestros clientes.',
    vision = 'Para el año 2030, Costurería Dianita será reconocida como la empresa artesanal de confección deportiva de mayor confianza en Macas, distinguida por la calidad de sus productos, la puntualidad en sus entregas y la capacidad de innovar en diseño, expandiendo su presencia a nivel nacional y convirtiéndose en referente del emprendimiento artesanal ecuatoriano.',
    ciudad = 'Macas',
    contacto = '+593 99 610 2656',
    horario = concat_ws(E'\n',
      'Lunes a viernes de 8h00 a 17h00',
      'Sábados de 9h00 a 13h00'
    ),
    condiciones = concat_ws(E'\n',
      'Anticipo del 50 % al confirmar',
      'Los cambios a un diseño aprobado tienen costo adicional',
      'Reemplazo sin costo de prendas defectuosas dentro de 15 días',
      'Descuento si la entrega se retrasa',
      'Tus diseños son tuyos: no se reproducen sin tu autorización'
    )
  where id = v_business_id;

  delete from public.business_stats where business_id = v_business_id;
  insert into public.business_stats (business_id, orden, valor, etiqueta)
  select v_business_id, v.*
  from (values
    (1, '$25–$45', 'precio por uniforme'),
    (2, '5', 'líneas de uniformes'),
    (3, '7–10', 'días de entrega'),
    (4, '100%', 'personalizado')
  ) as v;

  delete from public.business_highlights where business_id = v_business_id;
  insert into public.business_highlights (business_id, orden, titulo, descripcion)
  select v_business_id, v.*
  from (values
    (1, 'Personalización total', 'Cada uniforme se diseña a medida y refleja la identidad de tu equipo o institución.'),
    (2, 'Calidad artesanal', 'Supervisamos cada etapa para asegurar durabilidad y buen acabado.'),
    (3, 'Asesoría en diseño', 'Te orientamos en colores, tipografías y escudos sin costo adicional.'),
    (4, 'Entrega en 7 a 10 días', 'Planificamos tu pedido para entregarlo a tiempo.'),
    (5, 'Precios accesibles', 'Entre $25 y $45 según el diseño, con descuentos desde 10 unidades.'),
    (6, 'Calificación artesanal JNDA', 'La Junta Nacional de Defensa del Artesano avala nuestro trabajo.')
  ) as v;

  delete from public.business_steps where business_id = v_business_id;
  insert into public.business_steps (business_id, orden, titulo, descripcion)
  select v_business_id, v.*
  from (values
    (1, 'Cuéntanos tu pedido', 'Deporte, cantidad, tallas, colores.'),
    (2, 'Aprueba el diseño', 'Propuesta digital y orden de trabajo firmada.'),
    (3, 'Confirma con el 50 % de anticipo', ''),
    (4, 'Confección y personalización', 'Corte, costura, bordado, sublimación y estampado.'),
    (5, 'Control de calidad', ''),
    (6, 'Entrega', 'Pagas el saldo y recibes factura electrónica.')
  ) as v;

  insert into public.products_services (business_id, tipo, orden, nombre, descripcion)
  select v_business_id, 'producto', v.*
  from (values
    (1, 'Uniforme de fútbol', 'Confeccionado a medida, con nombres, números y escudo de tu equipo.'),
    (2, 'Uniforme de básquet', 'Prendas a la medida de tu equipo, con tus colores y numeración.'),
    (3, 'Uniforme de vóley', 'Diseño personalizado con los colores y la identidad de tu equipo.'),
    (4, 'Uniforme de atletismo', 'Prendas ligeras confeccionadas según tus tallas y colores.'),
    (5, 'Uniforme corporativo', 'Uniformes deportivos para empresas e instituciones, con tu logo.')
  ) as v (orden, nombre, descripcion)
  where not exists (
    select 1 from public.products_services p
    where p.business_id = v_business_id and p.nombre = v.nombre
  );
end $$;
