import type { DatabaseSync } from 'node:sqlite';
import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import { createAcessoGate, type AcessoGate } from './acesso/gate.ts';
import { createRegistrosRouter } from './registros/routes.ts';
import type { SecurityConfig } from './security/config.ts';
import { createGuards } from './security/guards.ts';

const BODY_LIMIT = '64kb';

/** Erros do parser (JSON malformado ou grande demais) voltam como JSON legível pelo Bubble. */
function handleBodyError(
  error: { status?: number },
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!error.status || error.status >= 500) {
    next(error);
    return;
  }
  res.status(error.status).json({ error: 'Corpo da requisição inválido.' });
}

export function createApiApp(
  db: DatabaseSync,
  onCreated: () => void,
  security: SecurityConfig,
  acesso: AcessoGate = createAcessoGate(),
): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', security.trustProxyHops);
  app.use(express.json({ limit: BODY_LIMIT }));
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api/acesso', acesso.router);
  app.use(
    '/api/registros',
    acesso.protectRegistros,
    createRegistrosRouter(db, onCreated, createGuards(security)),
  );
  app.use(handleBodyError);
  return app;
}
