import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// As colunas email_* são a fila de envio: gravadas na mesma linha, no mesmo INSERT
const SCHEMA = `
CREATE TABLE IF NOT EXISTS registros (
  id                    TEXT PRIMARY KEY,
  protocolo             TEXT NOT NULL UNIQUE,
  nome                  TEXT NOT NULL,
  produto               TEXT NOT NULL,
  processo_producao     TEXT NOT NULL,
  observacoes           TEXT NOT NULL DEFAULT '',
  qr_origem             TEXT,
  criado_em             TEXT NOT NULL,
  email_status          TEXT NOT NULL DEFAULT 'pending'
                        CHECK (email_status IN ('pending', 'sending', 'sent', 'failed')),
  email_attempts        INTEGER NOT NULL DEFAULT 0,
  email_next_attempt_at TEXT NOT NULL,
  email_sent_at         TEXT,
  email_error           TEXT
) STRICT;

CREATE INDEX IF NOT EXISTS idx_registros_email_queue
  ON registros (email_status, email_next_attempt_at);
CREATE INDEX IF NOT EXISTS idx_registros_criado_em ON registros (criado_em);
`;

export function openDatabase(filePath: string): DatabaseSync {
  if (filePath !== ':memory:') {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA);
  return db;
}
