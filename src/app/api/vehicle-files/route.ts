import { createClient } from '@/lib/supabase/server';
import {
  isVehicleFileId,
  isVehicleFileKind,
  ownedVehicleFilePath,
  VEHICLE_FILES_BUCKET,
  VEHICLE_FILE_LINK_SECONDS,
} from '@/lib/vehicle-files';

export const dynamic = 'force-dynamic';

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
};

function denied(status: number) {
  return new Response(null, { status, headers: privateHeaders });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const kind = params.get('kind');
  const id = params.get('id');
  if (!isVehicleFileKind(kind) || !isVehicleFileId(id)) return denied(404);

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return denied(401);

  let stored: string | null;
  let recordId: string | undefined;
  if (kind === 'document') {
    const { data, error } = await supabase.from('vehicle_documents')
      .select('file_url').eq('id', id).eq('user_id', user.id).maybeSingle();
    if (error || !data) return denied(404);
    stored = data.file_url;
  } else if (kind === 'attachment') {
    const { data, error } = await supabase.from('attachments')
      .select('file_url, record_id').eq('id', id).eq('user_id', user.id).maybeSingle();
    if (error || !data) return denied(404);
    stored = data.file_url;
    recordId = data.record_id ?? undefined;
  } else {
    const { data, error } = await supabase.from('vehicles')
      .select('photo_url').eq('id', id).eq('user_id', user.id).maybeSingle();
    if (error || !data) return denied(404);
    stored = data.photo_url;
  }

  const path = ownedVehicleFilePath(stored, kind, user.id, process.env.NEXT_PUBLIC_SUPABASE_URL!, recordId);
  if (!path) return denied(404);

  // A mesma sessão do usuário é usada no Storage: a política do bucket
  // precisa permitir a leitura antes que o Supabase possa assinar o link.
  const { data, error } = await supabase.storage.from(VEHICLE_FILES_BUCKET)
    .createSignedUrl(path, VEHICLE_FILE_LINK_SECONDS, kind === 'photo' ? undefined : { download: true });
  if (error || !data?.signedUrl) return denied(404);

  return new Response(null, {
    status: 302,
    headers: { ...privateHeaders, Location: data.signedUrl },
  });
}
