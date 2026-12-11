// Keep the MIME list and byte limit in sync with the vehicle-files bucket migration.
const MIME_BY_EXTENSION = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
} as const;

type VehicleFileMime = (typeof MIME_BY_EXTENSION)[keyof typeof MIME_BY_EXTENSION];
export const VEHICLE_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const VEHICLE_IMAGE_ACCEPT = '.jpg,.jpeg,.png,.webp,.heic,.heif';
export const VEHICLE_FILE_ACCEPT = `.pdf,${VEHICLE_IMAGE_ACCEPT}`;
export const VEHICLE_IMAGE_HINT = 'JPG, PNG, WebP, HEIC ou HEIF. Até 10 MB por arquivo.';
export const VEHICLE_FILE_HINT = `PDF, ${VEHICLE_IMAGE_HINT}`;

type FileMetadata = Pick<File, 'name' | 'type' | 'size'>;
type Validation =
  | { valid: true; mimeType: VehicleFileMime }
  | { valid: false; error: string };

/** UX validation only. The Storage service enforces bucket MIME and size limits. */
export function validateVehicleFile(file: FileMetadata, imageOnly = false): Validation {
  if (file.size === 0) return { valid: false, error: 'O arquivo está vazio.' };
  if (file.size > VEHICLE_FILE_MAX_BYTES) return { valid: false, error: 'O arquivo deve ter até 10 MB.' };
  const dot = file.name.lastIndexOf('.');
  const ext = dot > 0 ? file.name.slice(dot + 1).toLowerCase() : '';
  const mimeType = Object.hasOwn(MIME_BY_EXTENSION, ext)
    ? MIME_BY_EXTENSION[ext as keyof typeof MIME_BY_EXTENSION]
    : undefined;
  const declared = file.type.toLowerCase();
  if (!mimeType || (imageOnly && mimeType === 'application/pdf') ||
      (declared && declared !== 'application/octet-stream' && declared !== mimeType)) {
    return {
      valid: false,
      error: imageOnly ? VEHICLE_IMAGE_HINT : VEHICLE_FILE_HINT,
    };
  }
  return { valid: true, mimeType };
}
