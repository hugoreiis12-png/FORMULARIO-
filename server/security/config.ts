const MIN_SECRET_LENGTH = 32;
const DEFAULT_MAX_SUBMITS_PER_HOUR = 100;

export interface SecurityConfig {
  apiKey?: string;
  adminToken?: string;
  allowAnonymousSubmit: boolean;
  maxSubmitsPerHour: number;
  trustProxyHops: number;
}

export function readSecret(env: NodeJS.ProcessEnv, name: string): string | undefined {
  const value = env[name]?.trim();
  if (!value) return undefined;
  if (value.length < MIN_SECRET_LENGTH) {
    throw new Error(`${name} precisa ter pelo menos ${MIN_SECRET_LENGTH} caracteres.`);
  }
  return value;
}

export function loadSecurityConfig(env: NodeJS.ProcessEnv): SecurityConfig {
  return {
    apiKey: readSecret(env, 'REGISTRO_API_KEY'),
    adminToken: readSecret(env, 'ADMIN_TOKEN'),
    allowAnonymousSubmit: env.PUBLIC_FORM?.trim().toLowerCase() !== 'false',
    maxSubmitsPerHour: Number(env.SUBMIT_MAX_PER_HOUR) || DEFAULT_MAX_SUBMITS_PER_HOUR,
    trustProxyHops: Number(env.TRUST_PROXY) || 0,
  };
}
