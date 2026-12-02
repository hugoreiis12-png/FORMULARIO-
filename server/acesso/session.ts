import crypto from 'node:crypto';

export const SESSION_COOKIE = 'rq_acesso';
export const DAY_MS = 86_400_000;

function sign(value: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

/** O token guarda só a validade assinada: nenhum dado do colaborador vai no cookie. */
export function createSessionToken(secret: string, days: number, now = Date.now()): string {
  const expiresAt = String(now + days * DAY_MS);
  return `${expiresAt}.${sign(expiresAt, secret)}`;
}

export function isValidSessionToken(
  token: string | undefined,
  secret: string,
  now = Date.now(),
): boolean {
  const [expiresAt, signature] = token?.split('.') ?? [];
  if (!expiresAt || !signature) return false;
  const expected = Buffer.from(sign(expiresAt, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(expected, received) && Number(expiresAt) > now;
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}
