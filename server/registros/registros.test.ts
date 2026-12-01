import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { openDatabase } from '../database.ts';
import { buildRegistro } from './buildRegistro.ts';
import { deleteRegistro, insertRegistro, listRegistros } from './repository.ts';
import { parseRegistroPayload } from './validate.ts';

const VALID = {
  nome: '  Ana  ',
  produto: 'Alface',
  processoProducao: 'Lavagem',
  observacoes: "ok'); DROP TABLE registros;--",
  qrOrigem: 'ESTACAO-01',
};

describe('validação da borda', () => {
  it('aceita payload válido e remove espaços', () => {
    const parsed = parseRegistroPayload(VALID);
    assert.equal(parsed.ok && parsed.payload.nome, 'Ana');
  });

  it('recusa campo obrigatório vazio, observação longa e corpo inválido', () => {
    const cases = [{ ...VALID, nome: ' ' }, { ...VALID, observacoes: 'x'.repeat(151) }, null];
    for (const body of cases) assert.equal(parseRegistroPayload(body).ok, false);
  });
});

describe('persistência SQLite', () => {
  it('grava em disco, sobrevive à reabertura e trata o texto como dado', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'registros-'));
    const file = path.join(dir, 'teste.sqlite');
    const parsed = parseRegistroPayload(VALID);
    assert.ok(parsed.ok);
    const registro = buildRegistro(parsed.payload);

    const first = openDatabase(file);
    insertRegistro(first, registro);
    first.close();
    const reopened = openDatabase(file);

    const { registros, total } = listRegistros(reopened, 1, 10);
    assert.equal(total, 1);
    assert.deepEqual(registros[0], { ...registro, emailStatus: 'pending' });

    assert.equal(deleteRegistro(reopened, registro.id), true);
    assert.equal(deleteRegistro(reopened, registro.id), false);
    reopened.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('pagina a listagem', () => {
    const db = openDatabase(':memory:');
    for (let i = 0; i < 3; i += 1) {
      insertRegistro(db, buildRegistro({ ...VALID, nome: `Pessoa ${i}` }));
    }
    const page = listRegistros(db, 2, 2);
    assert.deepEqual([page.registros.length, page.total], [1, 3]);
  });
});
