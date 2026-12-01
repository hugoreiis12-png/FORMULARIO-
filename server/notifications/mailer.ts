import nodemailer from 'nodemailer';
import type { MailConfig } from '../config.ts';
import type { SendRegistroEmail } from './dispatcher.ts';
import { buildRegistroEmail } from './message.ts';

const CONNECTION_TIMEOUT_MS = 15_000;
const SOCKET_TIMEOUT_MS = 30_000;

export function createRegistroMailer(config: MailConfig): SendRegistroEmail {
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    // com usuário e senha, nunca autentica em conexão sem TLS
    requireTLS: Boolean(config.user) && !config.secure,
    auth: config.user ? { user: config.user, pass: config.pass } : undefined,
    connectionTimeout: CONNECTION_TIMEOUT_MS,
    greetingTimeout: CONNECTION_TIMEOUT_MS,
    socketTimeout: SOCKET_TIMEOUT_MS,
  });

  return async (registro) => {
    await transport.sendMail({
      from: config.from,
      to: config.to,
      // fixo por registro: um reenvio após queda é reconhecível como o mesmo e-mail
      messageId: `<registro-${registro.id}@registroqr>`,
      ...buildRegistroEmail(registro),
    });
  };
}
