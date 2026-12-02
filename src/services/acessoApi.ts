import type { AcessoStatus, CpfResult } from '../types';

const ACESSO_ENDPOINT = '/api/acesso';
const FORBIDDEN_STATUS = 403;
const DEFAULT_ERROR_MESSAGE = 'Não foi possível verificar o acesso.';

export async function getAcessoStatus(): Promise<AcessoStatus> {
  const response = await fetch(ACESSO_ENDPOINT);
  if (!response.ok) throw new Error(DEFAULT_ERROR_MESSAGE);
  return (await response.json()) as AcessoStatus;
}

export async function postCpf(cpf: string): Promise<CpfResult> {
  const response = await fetch(ACESSO_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cpf }),
  });
  if (response.status === FORBIDDEN_STATUS) return 'negado';
  if (response.ok) return 'autorizado';
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  throw new Error(data.error || DEFAULT_ERROR_MESSAGE);
}
