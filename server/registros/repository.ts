import type { DatabaseSync } from 'node:sqlite';
import type { RegistroProducao } from '../../src/types.ts';

export type EmailStatus = 'pending' | 'sending' | 'sent' | 'failed';

export type RegistroListItem = RegistroProducao & { emailStatus: EmailStatus };

export interface RegistroRow {
  id: string;
  protocolo: string;
  nome: string;
  produto: string;
  processo_producao: string;
  observacoes: string;
  qr_origem: string | null;
  criado_em: string;
  email_status: EmailStatus;
  email_attempts: number;
}

export function toRegistro(row: RegistroRow): RegistroProducao {
  return {
    id: row.id,
    protocolo: row.protocolo,
    nome: row.nome,
    produto: row.produto,
    processoProducao: row.processo_producao,
    observacoes: row.observacoes,
    ...(row.qr_origem ? { qrOrigem: row.qr_origem } : {}),
    criadoEm: row.criado_em,
  };
}

export function insertRegistro(db: DatabaseSync, registro: RegistroProducao): void {
  db.prepare(
    `INSERT INTO registros (id, protocolo, nome, produto, processo_producao,
       observacoes, qr_origem, criado_em, email_next_attempt_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    registro.id,
    registro.protocolo,
    registro.nome,
    registro.produto,
    registro.processoProducao,
    registro.observacoes,
    registro.qrOrigem ?? null,
    registro.criadoEm,
    registro.criadoEm,
  );
}

export function listRegistros(db: DatabaseSync, page: number, pageSize: number) {
  const rows = db
    .prepare('SELECT * FROM registros ORDER BY criado_em DESC, id LIMIT ? OFFSET ?')
    .all(pageSize, (page - 1) * pageSize) as unknown as RegistroRow[];
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM registros').get() as {
    total: number;
  };
  const registros: RegistroListItem[] = rows.map((row) => ({
    ...toRegistro(row),
    emailStatus: row.email_status,
  }));
  return { registros, page, pageSize, total };
}

export function deleteRegistro(db: DatabaseSync, id: string): boolean {
  return db.prepare('DELETE FROM registros WHERE id = ?').run(id).changes > 0;
}
