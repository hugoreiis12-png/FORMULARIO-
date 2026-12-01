import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { describe, it, type TestContext } from 'node:test';
import { createApiApp } from '../app.ts';
import { openDatabase } from '../database.ts';
import { loadSecurityConfig, type SecurityConfig } from './config.ts';

const API_KEY = 'k'.repeat(32);
const ADMIN_TOKEN = 'a'.repeat(32);
const BODY = JSON.stringify({ nome: 'Ana', produto: 'Alface', processoProducao: 'Lavagem' });

async function serve(t: TestContext, overrides: Partial<SecurityConfig> = {}) {
  const config: SecurityConfig = {
    apiKey: API_KEY,
    adminToken: ADMIN_TOKEN,
    allowAnonymousSubmit: false,
    maxSubmitsPerHour: 100,
    trustProxyHops: 0,
    ...overrides,
  };
  const server = createApiApp(openDatabase(':memory:'), () => {}, config).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/registros`;

  const submit = async (headers: Record<string, string> = {}, body = BODY) => {
    const all = { 'content-type': 'application/json', ...headers };
    return (await fetch(url, { method: 'POST', headers: all, body })).status;
  };
  const admin = async (method: string, token?: string, suffix = '') => {
    const headers: Record<string, string> = token ? { authorization: `Bearer ${token}` } : {};
    return (await fetch(url + suffix, { method, headers })).status;
  };
  return { submit, admin };
}

describe('envio', () => {
  it('com formulário público desligado, só aceita a chave certa', async (t) => {
    const { submit } = await serve(t);
    assert.equal(await submit(), 401);
    assert.equal(await submit({ 'x-api-key': 'errada' }), 401);
    assert.equal(await submit({ 'x-api-key': API_KEY }), 201);
  });

  it('sem chave configurada, nenhuma chave é aceita', async (t) => {
    const { submit } = await serve(t, { apiKey: undefined });
    assert.equal(await submit({ 'x-api-key': '' }), 401);
  });

  it('limita visitantes anônimos sem travar quem usa a chave', async (t) => {
    const { submit } = await serve(t, { allowAnonymousSubmit: true });
    for (let i = 0; i < 10; i += 1) assert.equal(await submit(), 201);
    assert.equal(await submit(), 429);
    assert.equal(await submit({ 'x-api-key': API_KEY }), 201);
  });

  it('aplica o teto geral por hora também a quem tem a chave', async (t) => {
    const { submit } = await serve(t, { maxSubmitsPerHour: 2 });
    const headers = { 'x-api-key': API_KEY };
    const statuses = [await submit(headers), await submit(headers), await submit(headers)];
    assert.deepEqual(statuses, [201, 201, 429]);
  });

  it('responde 400 em JSON malformado', async (t) => {
    const { submit } = await serve(t);
    assert.equal(await submit({ 'x-api-key': API_KEY }, '{"nome": Ana'), 400);
  });
});

describe('rotas administrativas', () => {
  it('exigem o token e não aceitam a chave de envio no lugar dele', async (t) => {
    const { admin } = await serve(t);
    assert.equal(await admin('GET'), 401);
    assert.equal(await admin('GET', API_KEY), 401);
    assert.equal(await admin('GET', ADMIN_TOKEN), 200);
    assert.equal(await admin('DELETE', undefined, '/qualquer'), 401);
    assert.equal(await admin('DELETE', ADMIN_TOKEN, '/qualquer'), 404);
  });

  it('ficam desativadas sem ADMIN_TOKEN', async (t) => {
    const { admin } = await serve(t, { adminToken: undefined });
    assert.equal(await admin('GET', ADMIN_TOKEN), 403);
  });
});

describe('configuração', () => {
  it('recusa segredo curto', () => {
    assert.throws(() => loadSecurityConfig({ REGISTRO_API_KEY: '123' }), /32 caracteres/);
  });
});
