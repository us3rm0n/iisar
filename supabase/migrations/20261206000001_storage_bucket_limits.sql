-- Límites de los buckets: cualquier usuario con sesión puede subir, así que el
-- tamaño y el tipo se limitan aquí (la app ya valida lo mismo en el navegador).
update storage.buckets
set file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'business-assets';

update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
where id = 'comprobantes';
