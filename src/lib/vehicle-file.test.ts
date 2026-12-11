import { describe, expect, it } from 'vitest';
import { validateVehicleFile, VEHICLE_FILE_MAX_BYTES } from './vehicle-file';

describe('validação de arquivo do veículo', () => {
  it.each([
    ['nota.PDF', 'application/pdf'],
    ['auto.jpg', 'image/jpeg'],
    ['auto.jpeg', 'image/jpeg'],
    ['recibo.png', 'image/png'],
    ['auto.webp', 'image/webp'],
    ['iPhone.HEIC', 'image/heic'],
    ['iPhone.HEIF', 'image/heif'],
  ])('aceita %s com o MIME correspondente no limite de bytes', (name, type) => {
    expect(validateVehicleFile({ name, type, size: VEHICLE_FILE_MAX_BYTES }))
      .toEqual({ valid: true, mimeType: type });
  });

  it('infere o MIME de uma extensão suportada quando o navegador não o identifica', () => {
    expect(validateVehicleFile({ name: 'auto.heic', type: '', size: 1 }))
      .toEqual({ valid: true, mimeType: 'image/heic' });
    expect(validateVehicleFile({ name: 'nota.pdf', type: 'application/octet-stream', size: 1 }))
      .toEqual({ valid: true, mimeType: 'application/pdf' });
  });

  it.each([
    { name: 'documento', type: 'application/pdf', size: 1 },
    { name: 'documento.pdf.html', type: 'application/pdf', size: 1 },
    { name: 'documento.pdf', type: 'text/html', size: 1 },
    { name: 'foto.svg', type: 'image/svg+xml', size: 1 },
    { name: 'nota.pdf', type: 'application/pdf', size: 0 },
    { name: 'nota.pdf', type: 'application/pdf', size: VEHICLE_FILE_MAX_BYTES + 1 },
  ])('recusa arquivo inválido: $name, $type, $size bytes', (file) => {
    expect(validateVehicleFile(file).valid).toBe(false);
  });

  it('diferencia foto de onboarding de documento PDF', () => {
    expect(validateVehicleFile({ name: 'nota.pdf', type: 'application/pdf', size: 1 }, true).valid).toBe(false);
    expect(validateVehicleFile({ name: 'foto.webp', type: 'image/webp', size: 1 }, true).valid).toBe(true);
  });
});
