import { formatCpf } from './cpf.ts';

const TIMEOUT_MS = 8_000;

export type CpfVerifier = (cpf: string) => Promise<boolean>;

interface BubbleResponse {
  response?: { results?: unknown[]; autorizado?: unknown };
}

async function callBubble(url: URL, token: string, init: RequestInit = {}): Promise<BubbleResponse> {
  const response = await fetch(url, {
    ...init,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Bubble respondeu ${response.status} na verificação de acesso.`);
  }
  return (await response.json()) as BubbleResponse;
}

/** Lista manual (tabela acesso formulario): CPF com ou sem pontuação e ativo = yes. */
export function createTableVerifier(tableUrl: string, token: string): CpfVerifier {
  return async (cpf) => {
    const constraints = [
      { key: 'cpf', constraint_type: 'in', value: [cpf, formatCpf(cpf)] },
      { key: 'ativo', constraint_type: 'equals', value: true },
    ];
    const search = new URL(tableUrl);
    search.searchParams.set('constraints', JSON.stringify(constraints));
    search.searchParams.set('limit', '1');
    const data = await callBubble(search, token);
    return (data.response?.results?.length ?? 0) > 0;
  };
}

/** Base existente: o workflow criptografa o CPF como o login e devolve { autorizado }. */
export function createWorkflowVerifier(workflowUrl: string, token: string): CpfVerifier {
  return async (cpf) => {
    const body = JSON.stringify({ cpf });
    const data = await callBubble(new URL(workflowUrl), token, { method: 'POST', body });
    return data.response?.autorizado === true;
  };
}

/** Libera se qualquer fonte autorizar; só falha se nenhuma autorizou e alguma deu erro. */
export function anyVerifier(verifiers: CpfVerifier[]): CpfVerifier {
  return async (cpf) => {
    const results = await Promise.allSettled(verifiers.map((verify) => verify(cpf)));
    if (results.some((result) => result.status === 'fulfilled' && result.value)) return true;
    const failure = results.find((result) => result.status === 'rejected');
    if (failure) throw failure.reason;
    return false;
  };
}
