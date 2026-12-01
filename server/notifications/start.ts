import type { DatabaseSync } from 'node:sqlite';
import type { MailConfig } from '../config.ts';
import { createDispatcher } from './dispatcher.ts';
import { createRegistroMailer } from './mailer.ts';
import { releaseInterruptedEmails } from './outbox.ts';

const RETRY_INTERVAL_MS = 60_000;

/** Devolve a função que dispara a fila logo após um novo registro. */
export function startEmailNotifications(
  db: DatabaseSync,
  config: MailConfig | null,
): () => void {
  if (!config) {
    console.warn(
      'SMTP não configurado (SMTP_HOST e SMTP_USER/MAIL_FROM): os registros são salvos e os e-mails ficam pendentes.',
    );
    return () => {};
  }

  releaseInterruptedEmails(db);
  const dispatcher = createDispatcher(db, createRegistroMailer(config));
  const trigger = () => {
    dispatcher.run().catch((error) => console.error('Erro na fila de e-mails:', error));
  };

  setInterval(trigger, RETRY_INTERVAL_MS).unref();
  trigger();
  console.log(`Notificações por e-mail ativas para ${config.to}`);
  return trigger;
}
