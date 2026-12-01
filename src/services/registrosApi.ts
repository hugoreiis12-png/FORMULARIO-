import type { NovoRegistroPayload, RegistroProducao } from '../types';

const REGISTROS_ENDPOINT = '/api/registros';
const DEFAULT_ERROR_MESSAGE = 'Falha ao enviar o formulário.';

export async function postRegistro(
  payload: NovoRegistroPayload,
): Promise<RegistroProducao> {
  const response = await fetch(REGISTROS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    registro?: RegistroProducao;
    error?: string;
  };

  if (!response.ok || !data.registro) {
    throw new Error(data.error || DEFAULT_ERROR_MESSAGE);
  }
  return data.registro;
}
