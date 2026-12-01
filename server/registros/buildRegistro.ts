import crypto from 'node:crypto';
import type { NovoRegistroPayload, RegistroProducao } from '../../src/types.ts';

const PROTOCOL_SUFFIX_BYTES = 3;

function buildProtocol(now: Date): string {
  const year = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(PROTOCOL_SUFFIX_BYTES).toString('hex').toUpperCase();
  return `REG-${year}${month}${day}-${suffix}`;
}

export function buildRegistro(
  payload: NovoRegistroPayload,
  now: Date = new Date(),
): RegistroProducao {
  return {
    id: crypto.randomUUID(),
    protocolo: buildProtocol(now),
    ...payload,
    criadoEm: now.toISOString(),
  };
}
