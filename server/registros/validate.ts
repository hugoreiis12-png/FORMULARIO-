import type { NovoRegistroPayload } from '../../src/types.ts';
import { validateFormulario } from '../../src/utils/validateFormulario.ts';

const FIELD_MAX_LENGTH = 120;
const QR_MAX_LENGTH = 200;

export type ParsedPayload =
  | { ok: true; payload: NovoRegistroPayload }
  | { ok: false; error: string };

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseRegistroPayload(body: unknown): ParsedPayload {
  const source = (typeof body === 'object' && body ? body : {}) as Record<string, unknown>;
  const field = (key: string) => toText(source[key]).slice(0, FIELD_MAX_LENGTH);

  const payload: NovoRegistroPayload = {
    nome: field('nome'),
    produto: field('produto'),
    processoProducao: field('processoProducao'),
    observacoes: toText(source.observacoes),
    qrOrigem: toText(source.qrOrigem).slice(0, QR_MAX_LENGTH) || undefined,
  };

  const error = validateFormulario(payload);
  return error ? { ok: false, error } : { ok: true, payload };
}
