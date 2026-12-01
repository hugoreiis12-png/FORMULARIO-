import type { DatabaseSync } from 'node:sqlite';
import type { RegistroProducao } from '../../src/types.ts';
import { claimNextEmail, markEmailFailed, markEmailSent, type OutboxItem } from './outbox.ts';

export const MAX_ATTEMPTS = 10;
const BACKOFF_MINUTES = [1, 5, 15, 60];
const MS_PER_MINUTE = 60_000;

export type SendRegistroEmail = (registro: RegistroProducao) => Promise<void>;

function nextAttemptDate(attempts: number, now: Date): Date | null {
  if (attempts >= MAX_ATTEMPTS) return null;
  const minutes = BACKOFF_MINUTES[Math.min(attempts, BACKOFF_MINUTES.length) - 1];
  return new Date(now.getTime() + minutes * MS_PER_MINUTE);
}

async function deliver(
  db: DatabaseSync,
  send: SendRegistroEmail,
  item: OutboxItem,
  now: () => Date,
): Promise<void> {
  const { id, protocolo } = item.registro;
  try {
    await send(item.registro);
    markEmailSent(db, id, now());
    console.log(`E-mail enviado: ${protocolo}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    markEmailFailed(db, id, message, nextAttemptDate(item.attempts, now()));
    console.error(`Falha no e-mail de ${protocolo} (tentativa ${item.attempts}): ${message}`);
  }
}

export function createDispatcher(
  db: DatabaseSync,
  send: SendRegistroEmail,
  now: () => Date = () => new Date(),
) {
  let running: Promise<void> | null = null;

  const drain = async () => {
    for (let item = claimNextEmail(db, now()); item; item = claimNextEmail(db, now())) {
      await deliver(db, send, item, now);
    }
  };

  return {
    run(): Promise<void> {
      running ??= drain().finally(() => {
        running = null;
      });
      return running;
    },
  };
}
