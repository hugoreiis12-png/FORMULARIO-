import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { RegistroProducao } from '../../src/types.ts';
import { openDatabase } from '../database.ts';
import { buildRegistro } from '../registros/buildRegistro.ts';
import { insertRegistro, listRegistros } from '../registros/repository.ts';
import { createDispatcher, MAX_ATTEMPTS } from './dispatcher.ts';
import { buildRegistroEmail } from './message.ts';
import { claimNextEmail, releaseInterruptedEmails } from './outbox.ts';

const START = new Date('2026-12-01T12:00:00.000Z');
const ONE_HOUR_MS = 3_600_000;

function setup() {
  const db = openDatabase(':memory:');
  const registro = buildRegistro(
    { nome: 'Ana', produto: 'Alface', processoProducao: 'Lavagem', observacoes: '' },
    START,
  );
  insertRegistro(db, registro);
  const status = () => listRegistros(db, 1, 10).registros[0].emailStatus;
  return { db, registro, status };
}

describe('fila de e-mails', () => {
  it('envia uma única vez, mesmo com disparos simultâneos', async () => {
    const { db, status } = setup();
    const sent: RegistroProducao[] = [];
    const dispatcher = createDispatcher(db, async (item) => void sent.push(item), () => START);

    await Promise.all([dispatcher.run(), dispatcher.run()]);
    await dispatcher.run();

    assert.equal(sent.length, 1);
    assert.equal(status(), 'sent');
  });

  it('mantém o item pendente após falha e reenvia depois do intervalo', async (t) => {
    t.mock.method(console, 'error', () => {});
    const { db, status } = setup();
    let clock = START;
    let calls = 0;
    const send = async () => {
      calls += 1;
      if (calls === 1) throw new Error('SMTP fora do ar');
    };
    const dispatcher = createDispatcher(db, send, () => clock);

    await dispatcher.run();
    await dispatcher.run();
    assert.deepEqual([calls, status()], [1, 'pending']);

    clock = new Date(START.getTime() + ONE_HOUR_MS);
    await dispatcher.run();
    assert.deepEqual([calls, status()], [2, 'sent']);
  });

  it(`desiste após ${MAX_ATTEMPTS} tentativas`, async (t) => {
    t.mock.method(console, 'error', () => {});
    const { db, status } = setup();
    let clock = START;
    let calls = 0;
    const send = async () => {
      calls += 1;
      throw new Error('recusado');
    };
    const dispatcher = createDispatcher(db, send, () => clock);

    for (let round = 0; round < MAX_ATTEMPTS + 3; round += 1) {
      await dispatcher.run();
      clock = new Date(clock.getTime() + ONE_HOUR_MS * 2);
    }

    assert.deepEqual([calls, status()], [MAX_ATTEMPTS, 'failed']);
  });

  it('recupera envio interrompido por queda do processo', () => {
    const { db, status } = setup();
    claimNextEmail(db, START);
    assert.equal(status(), 'sending');

    assert.equal(releaseInterruptedEmails(db), 1);
    assert.equal(status(), 'pending');
  });
});

describe('conteúdo do e-mail', () => {
  it('escapa HTML e impede quebra de linha no assunto', () => {
    const { registro } = setup();
    const email = buildRegistroEmail({
      ...registro,
      nome: '<script>alert(1)</script>',
      produto: 'Alface\r\nBcc: outro@exemplo.com',
    });

    assert.ok(!email.html.includes('<script>'));
    assert.ok(email.html.includes('&lt;script&gt;'));
    assert.ok(!/[\r\n]/.test(email.subject));
  });
});
