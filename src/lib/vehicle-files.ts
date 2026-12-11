const folders = {
  document: 'documents',
  attachment: 'attachments',
  photo: 'vehicles',
} as const;

export const VEHICLE_FILES_BUCKET = 'vehicle-files';
export type VehicleFileKind = keyof typeof folders;
export const VEHICLE_FILE_LINK_SECONDS = 60;
const legacyPrefix = '/storage/v1/object/public/vehicle-files/';
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const segmentPattern = /^[a-z0-9_.+-]+$/i;

export function isVehicleFileKind(value: string | null): value is VehicleFileKind {
  return value === 'document' || value === 'attachment' || value === 'photo';
}

export function isVehicleFileId(value: string | null): value is string {
  return value !== null && uuidPattern.test(value);
}

export function vehicleFileHref(kind: VehicleFileKind, id: string): string {
  return '/api/vehicle-files?' + new URLSearchParams({ kind, id });
}

/** Converte o caminho atual ou a URL antiga do mesmo projeto em uma chave do Storage. */
export function ownedVehicleFilePath(
  stored: string | null,
  kind: VehicleFileKind,
  userId: string,
  projectUrl: string,
  recordId?: string,
): string | null {
  if (!stored) return null;
  let parts: string[];
  try {
    if (/^https?:\/\//i.test(stored)) {
      const url = new URL(stored);
      if (url.origin !== new URL(projectUrl).origin || url.username || url.password ||
          url.search || url.hash || !url.pathname.startsWith(legacyPrefix)) return null;
      parts = url.pathname.slice(legacyPrefix.length).split('/').map(decodeURIComponent);
    } else {
      parts = stored.split('/');
    }
  } catch {
    return null;
  }
  if (parts.some((part) => !segmentPattern.test(part) || part === '.' || part === '..')) return null;
  if (parts[0] !== folders[kind] || parts[1] !== userId) return null;
  if (kind === 'attachment') {
    if (!recordId || parts.length !== 4 || parts[2] !== recordId) return null;
  } else if (parts.length !== 3) {
    return null;
  }
  return parts.join('/');
}
