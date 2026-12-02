import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Express } from 'express';
import {
  anyVerifier,
  createTableVerifier,
  createWorkflowVerifier,
  type CpfVerifier,
} from './server/acesso/bubbleVerifier.ts';
import { loadAcessoConfig, type AcessoConfig } from './server/acesso/config.ts';
import { createAcessoGate } from './server/acesso/gate.ts';
import { createApiApp } from './server/app.ts';
import { loadMailConfig } from './server/config.ts';
import { openDatabase } from './server/database.ts';
import { startEmailNotifications } from './server/notifications/start.ts';
import { loadSecurityConfig } from './server/security/config.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATABASE_PATH =
  process.env.DATABASE_PATH || path.resolve(__dirname, 'data', 'registros.sqlite');

async function mountFrontend(app: Express, publicHost?: string): Promise<void> {
  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    return;
  }
  const distDir = path.resolve(__dirname, 'dist');
  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  // o nome público usa o tema laranja; marcar no HTML evita piscar o verde antes
  const publicIndexHtml = indexHtml.replace('<html', '<html data-tema="laranja"');
  app.use(express.static(distDir, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.type('html').send(req.hostname === publicHost ? publicIndexHtml : indexHtml);
  });
}

function buildAcessoGate(config: AcessoConfig | null) {
  if (!config) return createAcessoGate();
  console.log(`Verificação por CPF ativa em ${config.publicHost}`);
  const verifiers = [
    config.workflowUrl && createWorkflowVerifier(config.workflowUrl, config.bubbleToken),
    config.tableUrl && createTableVerifier(config.tableUrl, config.bubbleToken),
  ].filter((verify): verify is CpfVerifier => Boolean(verify));
  return createAcessoGate({ config, verify: anyVerifier(verifiers) });
}

async function startServer() {
  const security = loadSecurityConfig(process.env);
  if (!security.allowAnonymousSubmit && !security.apiKey) {
    console.warn('PUBLIC_FORM=false sem REGISTRO_API_KEY: nenhum envio será aceito.');
  }
  const db = openDatabase(DATABASE_PATH);
  const notifyNewRegistro = startEmailNotifications(db, loadMailConfig(process.env));

  const acesso = loadAcessoConfig(process.env);
  const app = createApiApp(db, notifyNewRegistro, security, buildAcessoGate(acesso));
  await mountFrontend(app, acesso?.publicHost);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor RegistroQR rodando na porta ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});
