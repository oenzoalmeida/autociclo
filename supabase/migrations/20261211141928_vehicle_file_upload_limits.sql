-- Restringe novas cargas ao bucket de arquivos dos veículos. Não altera
-- public, políticas RLS, objetos existentes ou outros buckets.
do $$
declare
  max_bytes constant bigint := 10485760;
  supported constant text[] := array[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'
  ];
  current_size bigint;
  current_mime text[];
  effective_mime text[] := supported;
begin
  select file_size_limit, allowed_mime_types
    into current_size, current_mime
  from storage.buckets
  where id = 'vehicle-files'
  for update;

  if not found then
    raise exception 'Bucket vehicle-files não foi encontrado; confira a configuração de Storage.';
  end if;

  -- Não ampliar restrição já configurada. O Storage interpreta array vazio
  -- como ausência de filtro; por isso interseção vazia deve parar a migração.
  if cardinality(current_mime) > 0 then
    select array(
      select candidate
      from unnest(supported) with ordinality as types(candidate, ord)
      where exists (
        select 1 from unnest(current_mime) as configured(mime)
        where lower(trim(split_part(mime, ';', 1))) in (candidate, split_part(candidate, '/', 1) || '/*')
      )
      order by ord
    ) into effective_mime;
    if cardinality(effective_mime) = 0 then
      raise exception 'Restrições MIME de vehicle-files incompatíveis; revise a configuração antes da migração.';
    end if;
  end if;

  update storage.buckets
  set file_size_limit = least(coalesce(current_size, max_bytes), max_bytes),
      allowed_mime_types = effective_mime
  where id = 'vehicle-files';
end $$;
