import { beforeEach, describe, expect, it, vi } from 'vitest';
import { vehicleFileHref } from '@/lib/vehicle-files';

const mock = vi.hoisted(() => {
  const getUser = vi.fn();
  const maybeSingle = vi.fn();
  const createSignedUrl = vi.fn();
  const query = { select: vi.fn(), eq: vi.fn(), maybeSingle };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  return {
    getUser, maybeSingle, createSignedUrl, query,
    table: vi.fn(() => query),
    bucket: vi.fn(() => ({ createSignedUrl })),
  };
});

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: mock.getUser },
    from: mock.table,
    storage: { from: mock.bucket },
  }),
}));

import { GET } from './route';

const userId = 'aaaaaaaa-0000-0000-0000-000000000001';
const objectId = 'aaaaaaaa-0000-0000-0000-000000000002';
const recordId = 'aaaaaaaa-0000-0000-0000-000000000003';
const project = 'https://example.supabase.co';
const signed = project + '/storage/v1/object/sign/vehicle-files/file?token=example';

function request(kind: 'document' | 'attachment' | 'photo' = 'document') {
  return new Request('http://localhost' + vehicleFileHref(kind, objectId));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', project);
  mock.getUser.mockResolvedValue({ data: { user: { id: userId } }, error: null });
  mock.maybeSingle.mockResolvedValue({ data: { file_url: `documents/${userId}/2026-nota.pdf` }, error: null });
  mock.createSignedUrl.mockResolvedValue({ data: { signedUrl: signed }, error: null });
});

describe('arquivos privados do veículo', () => {
  it('gera download temporário para o documento do dono, sem cache', async () => {
    const res = await GET(request());
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(signed);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(mock.table).toHaveBeenCalledWith('vehicle_documents');
    expect(mock.query.eq).toHaveBeenCalledWith('id', objectId);
    expect(mock.query.eq).toHaveBeenCalledWith('user_id', userId);
    expect(mock.bucket).toHaveBeenCalledWith('vehicle-files');
    expect(mock.createSignedUrl).toHaveBeenCalledWith(`documents/${userId}/2026-nota.pdf`, 60, { download: true });
  });

  it('interpreta a referência antiga de um anexo e exige a pasta do registro', async () => {
    const path = `attachments/${userId}/${recordId}/2026-nota.pdf`;
    mock.maybeSingle.mockResolvedValue({ data: {
      file_url: `${project}/storage/v1/object/public/vehicle-files/${path}`, record_id: recordId,
    }, error: null });
    expect((await GET(request('attachment'))).status).toBe(302);
    expect(mock.createSignedUrl).toHaveBeenCalledWith(path, 60, { download: true });
    mock.createSignedUrl.mockClear();
    mock.maybeSingle.mockResolvedValue({ data: { file_url: path, record_id: objectId }, error: null });
    expect((await GET(request('attachment'))).status).toBe(404);
    expect(mock.createSignedUrl).not.toHaveBeenCalled();
  });

  it('gera link de foto para exibição, sem forçar download', async () => {
    const photo = `vehicles/${userId}/123.png`;
    mock.maybeSingle.mockResolvedValue({ data: { photo_url: photo }, error: null });
    expect((await GET(request('photo'))).status).toBe(302);
    expect(mock.createSignedUrl).toHaveBeenCalledWith(photo, 60, undefined);
  });

  it('recusa a solicitação sem sessão antes de consultar dados', async () => {
    mock.getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect((await GET(request())).status).toBe(401);
    expect(mock.table).not.toHaveBeenCalled();
    expect(mock.createSignedUrl).not.toHaveBeenCalled();
  });

  it('não emite link quando o registro não está disponível para a conta', async () => {
    mock.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect((await GET(request())).status).toBe(404);
    expect(mock.createSignedUrl).not.toHaveBeenCalled();
  });

  it('respeita a recusa do Storage sem expor detalhes', async () => {
    mock.createSignedUrl.mockResolvedValue({ data: null, error: { message: 'não permitido' } });
    const res = await GET(request());
    expect(res.status).toBe(404);
    expect(res.headers.has('location')).toBe(false);
    expect(await res.text()).toBe('');
  });

  it.each([
    'https://other.example/storage/v1/object/public/vehicle-files/documents/',
    '/storage/v1/object/public/vehicle-files/documents/',
    'vehicles/',
  ])('rejeita referência que não corresponde ao tipo e ao projeto: %s', async (prefix) => {
    mock.maybeSingle.mockResolvedValue({ data: { file_url: prefix + userId + '/nota.pdf' }, error: null });
    expect((await GET(request())).status).toBe(404);
    expect(mock.createSignedUrl).not.toHaveBeenCalled();
  });
});
