const DEFAULT_RECIPIENT = 'monica.carvalho@grupocampanha.com.br';
const DEFAULT_SMTP_PORT = 587;
const IMPLICIT_TLS_PORT = 465;

export interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  to: string;
}

export function loadMailConfig(env: NodeJS.ProcessEnv): MailConfig | null {
  const host = env.SMTP_HOST?.trim();
  const user = env.SMTP_USER?.trim() || undefined;
  const from = env.MAIL_FROM?.trim() || user;
  if (!host || !from) return null;

  const port = Number(env.SMTP_PORT) || DEFAULT_SMTP_PORT;
  return {
    host,
    port,
    secure: env.SMTP_SECURE === 'true' || port === IMPLICIT_TLS_PORT,
    user,
    pass: env.SMTP_PASS || undefined,
    from,
    to: env.REGISTRO_EMAIL_TO?.trim() || DEFAULT_RECIPIENT,
  };
}
