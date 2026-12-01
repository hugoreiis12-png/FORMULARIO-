export const DEFAULT_QR_ORIGEM = 'ESTACAO-01';

export function buildFormPath(qrOrigem: string): string {
  const params = new URLSearchParams({ qr: qrOrigem });
  return `/formulario?${params.toString()}`;
}

export function buildFormUrl(origin: string, qrOrigem: string): string {
  return `${origin}${buildFormPath(qrOrigem)}`;
}
