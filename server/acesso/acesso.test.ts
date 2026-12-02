import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, it, type TestContext } from 'node:test';
import { createApiApp } from '../app.ts';
import { openDatabase } from '../database.ts';
import type { SecurityConfig } from '../security/config.ts';
import {
  anyVerifier,
  createTableVerifier,
  createWorkflowVerifier,
  type CpfVerifier,
} from './bubbleVerifier.ts';
import { normalizeCpf } from './cpf.ts';
import { createAcessoGate } from './gate.ts';
import { createSessionToken, isValidSessionToken } from './session.ts';

const VALID_CPF = '529.982.247-25';
const SECRET = 's'.repeat(32);
const REGISTRO = JSON.stringify({ nome: 'Ana', produto: 'Alface', processoProducao: 'Lavagem' });
const SECURITY: SecurityConfig = {
  allowAnonymousSubmit: true,
  maxSubmitsPerHour: 100,
  trustProxyHops: 0,
};

async function serve(t: TestContext, verify: CpfVerifier, publicHost = '127.0.0.1') {
  const config = { publicHost, sessionSecret: SECRET, sessionDays: 7, bubbleToken: '' };
  const app = createApiApp(openDatabase(':memory:'), () => {}, SECURITY, createAcessoGate({ config, verify }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  const call = (path: string, method = 'GET', body?: string, cookie?: string) =>
    fetch(base + path, {
      method,
      body,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    });
  const login = (cpf: string) => call('/acesso', 'POST', JSON.stringify({ cpf }));
  return { call, login };
}

describe('CPF', () => {
  it('aceita com ou sem pontuação e recusa dígito ou formato errado', () => {
    assert.equal(normalizeCpf(VALID_CPF), '52998224725');
    assert.equal(normalizeCpf('52998224725'), '52998224725');
    assert.equal(normalizeCpf('529.982.247-24'), null);
    assert.equal(normalizeCpf('111.111.111-11'), null);
    assert.equal(normalizeCpf(52998224725), null);
  });
});

describe('sessão', () => {
  it('recusa token adulterado ou vencido', () => {
    const token = createSessionToken(SECRET, 7, 1_000);
    assert.ok(isValidSessionToken(token, SECRET, 2_000));
    assert.ok(!isValidSessionToken(token, 'x'.repeat(32), 2_000));
    assert.ok(!isValidSessionToken(token.replace(/^\d/, '9'), SECRET, 2_000));
    assert.ok(!isValidSessionToken(token, SECRET, 1_000 + 8 * 86_400_000));
    assert.ok(!isValidSessionToken(undefined, SECRET));
  });
});

describe('acesso pelo nome público', () => {
  it('exige CPF autorizado antes de enviar e não envia o CPF ao cookie', async (t) => {
    const received: string[] = [];
    const { call, login } = await serve(t, async (cpf) => (received.push(cpf), true));
    assert.deepEqual(await (await call('/acesso')).json(), { exigido: true, liberado: false });
    assert.equal((await call('/registros', 'POST', REGISTRO)).status, 401);

    const response = await login(VALID_CPF);
    assert.equal(response.status, 200);
    assert.deepEqual(received, ['52998224725']);
    const cookie = response.headers.get('set-cookie')!.split(';')[0];
    assert.ok(!cookie.includes('52998224725'));
    assert.equal((await call('/registros', 'POST', REGISTRO, cookie)).status, 201);
  });

  it('nega CPF não autorizado e recusa CPF inválido sem consultar o Bubble', async (t) => {
    let calls = 0;
    const { login } = await serve(t, async () => (calls += 1, false));
    assert.equal((await login('123')).status, 400);
    assert.equal(calls, 0);
    const denied = await login(VALID_CPF);
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get('set-cookie'), null);
  });

  it('responde 503 quando o Bubble falha, sem liberar', async (t) => {
    const { login } = await serve(t, async () => {
      throw new Error('fora do ar');
    });
    assert.equal((await login(VALID_CPF)).status, 503);
  });

  it('limita tentativas por visitante', async (t) => {
    const { login } = await serve(t, async () => false);
    for (let i = 0; i < 5; i += 1) assert.equal((await login(VALID_CPF)).status, 403);
    assert.equal((await login(VALID_CPF)).status, 429);
  });

  it('esconde as rotas administrativas', async (t) => {
    const { call } = await serve(t, async () => true);
    assert.equal((await call('/registros')).status, 404);
    assert.equal((await call('/registros/qualquer', 'DELETE')).status, 404);
  });
});

describe('consulta ao Bubble', () => {
  async function fakeBubble(t: TestContext, status: number, response: object) {
    const seen: { url?: URL; auth?: string; body?: string } = {};
    const server = createServer((req, res) => {
      seen.url = new URL(req.url!, 'http://bubble');
      seen.auth = req.headers.authorization;
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        seen.body = body;
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ response }));
      });
    }).listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    t.after(() => server.close());
    return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/x`, seen };
  }

  it('tabela: busca CPF ativo com e sem pontuação e usa o token', async (t) => {
    const { url, seen } = await fakeBubble(t, 200, { results: [{ _id: '1' }] });
    assert.equal(await createTableVerifier(url, 'tok')('52998224725'), true);
    assert.equal(seen.auth, 'Bearer tok');
    assert.deepEqual(JSON.parse(seen.url!.searchParams.get('constraints')!), [
      { key: 'cpf', constraint_type: 'in', value: ['52998224725', '529.982.247-25'] },
      { key: 'ativo', constraint_type: 'equals', value: true },
    ]);
  });

  it('workflow: envia o CPF e lê autorizado', async (t) => {
    const yes = await fakeBubble(t, 200, { autorizado: true });
    assert.equal(await createWorkflowVerifier(yes.url, 'tok')('52998224725'), true);
    assert.deepEqual(JSON.parse(yes.seen.body!), { cpf: '52998224725' });
    const no = await fakeBubble(t, 200, { autorizado: false });
    assert.equal(await createWorkflowVerifier(no.url, 'tok')('52998224725'), false);
    await assert.rejects(createWorkflowVerifier((await fakeBubble(t, 401, {})).url, 'tok')('1'));
  });

  it('libera se qualquer fonte autorizar, mesmo com a outra fora do ar', async () => {
    const yes: CpfVerifier = async () => true;
    const no: CpfVerifier = async () => false;
    const down: CpfVerifier = async () => {
      throw new Error('fora do ar');
    };
    assert.equal(await anyVerifier([down, yes])('1'), true);
    assert.equal(await anyVerifier([no, no])('1'), false);
    await assert.rejects(anyVerifier([no, down])('1'), /fora do ar/);
  });
});

describe('acesso pela rede local', () => {
  it('continua livre, sem pedir CPF', async (t) => {
    const { call } = await serve(t, async () => false, 'formulario.exemplo.com');
    assert.deepEqual(await (await call('/acesso')).json(), { exigido: false, liberado: true });
    assert.equal((await call('/registros', 'POST', REGISTRO)).status, 201);
  });
});
