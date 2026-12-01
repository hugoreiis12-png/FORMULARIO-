import type { DatabaseSync } from 'node:sqlite';
import type { RegistroProducao } from '../../src/types.ts';
import { toRegistro, type RegistroRow } from '../registros/repository.ts';

export interface OutboxItem {
  registro: RegistroProducao;
  attempts: number;
}

/** Reserva e conta a tentativa num único UPDATE, para o mesmo item não sair duas vezes. */
export function claimNextEmail(db: DatabaseSync, now: Date): OutboxItem | null {
  const row = db
    .prepare(
      `UPDATE registros
          SET email_status = 'sending', email_attempts = email_attempts + 1
        WHERE id = (SELECT id FROM registros
                     WHERE email_status = 'pending' AND email_next_attempt_at <= ?
                     ORDER BY criado_em LIMIT 1)
        RETURNING *`,
    )
    .get(now.toISOString()) as unknown as RegistroRow | undefined;
  return row ? { registro: toRegistro(row), attempts: row.email_attempts } : null;
}

export function markEmailSent(db: DatabaseSync, id: string, now: Date): void {
  db.prepare(
    `UPDATE registros SET email_status = 'sent', email_sent_at = ?, email_error = NULL
      WHERE id = ?`,
  ).run(now.toISOString(), id);
}

/** Sem nextAttemptAt as tentativas acabaram e o item fica como 'failed'. */
export function markEmailFailed(
  db: DatabaseSync,
  id: string,
  error: string,
  nextAttemptAt: Date | null,
): void {
  db.prepare(
    `UPDATE registros
        SET email_status = ?, email_error = ?,
            email_next_attempt_at = COALESCE(?, email_next_attempt_at)
      WHERE id = ?`,
  ).run(nextAttemptAt ? 'pending' : 'failed', error, nextAttemptAt?.toISOString() ?? null, id);
}

/** Itens presos em 'sending' são de um processo que caiu no meio do envio. */
export function releaseInterruptedEmails(db: DatabaseSync): number {
  const result = db
    .prepare(`UPDATE registros SET email_status = 'pending' WHERE email_status = 'sending'`)
    .run();
  return Number(result.changes);
}
