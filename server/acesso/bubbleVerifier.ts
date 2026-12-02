import { formatCpf } from './cpf.ts';

const TIMEOUT_MS = 8_000;

export type CpfVerifier = (cpf: string) => Promise<boolean>;

interface DataApiSearchResponse {
  response?: { results?: unknown[] };
}

/** Busca o CPF ativo na tabela de acesso pela Data API; o token nunca sai do servidor. */
export function createBubbleVerifier(tableUrl: string, token: string): CpfVerifier {
  return async (cpf) => {
    const constraints = [
      // o RH pode cadastrar com ou sem pontuação
      { key: 'cpf', constraint_type: 'in', value: [cpf, formatCpf(cpf)] },
      { key: 'ativo', constraint_type: 'equals', value: true },
    ];
    const search = new URL(tableUrl);
    search.searchParams.set('constraints', JSON.stringify(constraints));
    search.searchParams.set('limit', '1');

    const response = await fetch(search, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Bubble respondeu ${response.status} na verificação de acesso.`);
    }
    const data = (await response.json()) as DataApiSearchResponse;
    return (data.response?.results?.length ?? 0) > 0;
  };
}
