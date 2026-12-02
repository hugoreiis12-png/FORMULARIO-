import { readSecret } from '../security/config.ts';

const DEFAULT_SESSION_DAYS = 7;

export interface AcessoConfig {
  publicHost: string;
  sessionSecret: string;
  sessionDays: number;
  tableUrl?: string;
  workflowUrl?: string;
  bubbleToken: string;
}

function required(value: string | undefined, name: string): string {
  if (!value) throw new Error(`${name} é obrigatório quando PUBLIC_HOST está definido.`);
  return value;
}

/** Sem PUBLIC_HOST a verificação por CPF fica desligada (só acesso pela rede local). */
export function loadAcessoConfig(env: NodeJS.ProcessEnv): AcessoConfig | null {
  const publicHost = env.PUBLIC_HOST?.trim().toLowerCase();
  if (!publicHost) return null;
  const tableUrl = env.BUBBLE_ACESSO_URL?.trim() || undefined;
  const workflowUrl = env.BUBBLE_VERIFY_URL?.trim() || undefined;
  if (!tableUrl && !workflowUrl) {
    throw new Error('Defina BUBBLE_VERIFY_URL e/ou BUBBLE_ACESSO_URL quando PUBLIC_HOST está definido.');
  }
  return {
    publicHost,
    sessionSecret: required(readSecret(env, 'ACESSO_SESSION_SECRET'), 'ACESSO_SESSION_SECRET'),
    sessionDays: Number(env.ACESSO_SESSION_DAYS) || DEFAULT_SESSION_DAYS,
    tableUrl,
    workflowUrl,
    bubbleToken: required(env.BUBBLE_API_TOKEN?.trim(), 'BUBBLE_API_TOKEN'),
  };
}
