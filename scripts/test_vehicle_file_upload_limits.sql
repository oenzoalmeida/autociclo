-- Execute apenas após as migrações no Postgres descartável da CI.
begin;

do $$ begin
  if not exists (
    select 1 from storage.buckets
    where id = 'vehicle-files'
      and public is false
      and file_size_limit = 10485760
      and allowed_mime_types = array[
        'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'
      ]
  ) then raise exception 'Restrições iniciais do bucket de veículos divergentes'; end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('outro-bucket', 'outro-bucket', true, 131313, array['text/plain']);
insert into storage.objects (bucket_id, name)
values ('vehicle-files', 'documento-existente.pdf');

-- Simula uma configuração manual mais estrita no ambiente descartável.
update storage.buckets
set public = true, file_size_limit = 4194304,
    allowed_mime_types = array['application/pdf', 'image/png', 'text/plain']
where id = 'vehicle-files';
create temporary table storage_policies_before on commit drop as
select * from pg_policies where schemaname = 'storage';

\ir ../supabase/migrations/20261210144028_vehicle_file_upload_limits.sql
\ir ../supabase/migrations/20261210144028_vehicle_file_upload_limits.sql

do $$ begin
  if not exists (
    select 1 from storage.buckets
    where id = 'vehicle-files'
      and public is true
      and file_size_limit = 4194304
      and allowed_mime_types = array['application/pdf', 'image/png']
  ) then raise exception 'A migração ampliou restrições ou mexeu na visibilidade'; end if;
  if not exists (
    select 1 from storage.buckets
    where id = 'outro-bucket' and public and file_size_limit = 131313
      and allowed_mime_types = array['text/plain']
  ) then raise exception 'Outro bucket foi modificado'; end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'vehicle-files' and name = 'documento-existente.pdf'
  ) then raise exception 'Objeto anterior foi removido'; end if;
  if exists (
    (select * from pg_policies where schemaname = 'storage' except select * from storage_policies_before)
    union all
    (select * from storage_policies_before except select * from pg_policies where schemaname = 'storage')
  ) then raise exception 'Política de Storage alterada'; end if;
end $$;

update storage.buckets set allowed_mime_types = array['image/*']
where id = 'vehicle-files';
\ir ../supabase/migrations/20261210144028_vehicle_file_upload_limits.sql
do $$ begin
  if not exists (
    select 1 from storage.buckets where id = 'vehicle-files'
      and allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
  ) then raise exception 'Filtro de MIME existente com curinga não foi preservado'; end if;
end $$;

rollback;
