/** A barra é válida na query: mantê-la legível deixa ?qr=ESTACAO-02/NORDESTE como foi pedido. */
export function buildFormPath(qrOrigem: string): string {
  const qr = encodeURIComponent(qrOrigem).replace(/%2F/gi, '/');
  return `/formulario?qr=${qr}`;
}

export function buildFormUrl(origin: string, qrOrigem: string): string {
  return `${origin}${buildFormPath(qrOrigem)}`;
}
