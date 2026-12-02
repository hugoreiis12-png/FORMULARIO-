import { Router } from 'express';
import type { Request, RequestHandler, Response } from 'express';
import { createRateLimiter } from '../security/rateLimit.ts';
import type { CpfVerifier } from './bubbleVerifier.ts';
import type { AcessoConfig } from './config.ts';
import { normalizeCpf } from './cpf.ts';
import { DAY_MS, SESSION_COOKIE, createSessionToken, isValidSessionToken, readCookie } from './session.ts';

const ATTEMPTS_PER_VISITOR = 5;
const ATTEMPTS_WINDOW_MS = 15 * 60_000;
const ATTEMPTS_PER_HOUR = 300;
const ONE_HOUR_MS = 60 * 60_000;

export interface AcessoOptions {
  config: AcessoConfig;
  verify: CpfVerifier;
}

export interface AcessoGate {
  router: Router;
  protectRegistros: RequestHandler;
}

function createAttemptLimiters(): RequestHandler[] {
  return [
    createRateLimiter({
      max: ATTEMPTS_PER_VISITOR,
      windowMs: ATTEMPTS_WINDOW_MS,
      keyOf: (req) => req.ip ?? 'desconhecido',
    }),
    createRateLimiter({ max: ATTEMPTS_PER_HOUR, windowMs: ONE_HOUR_MS, keyOf: () => 'todos' }),
  ];
}

/** Na rede local (ou sem PUBLIC_HOST) nada muda; no nome público exige CPF verificado. */
export function createAcessoGate(options?: AcessoOptions): AcessoGate {
  const isPublic = (req: Request) => req.hostname === options?.config.publicHost;
  const hasSession = (req: Request) =>
    Boolean(options) &&
    isValidSessionToken(readCookie(req.get('cookie'), SESSION_COOKIE), options!.config.sessionSecret);

  const router = Router();
  router.get('/', (req, res) => {
    const exigido = isPublic(req);
    res.json({ exigido, liberado: !exigido || hasSession(req) });
  });
  if (options) router.post('/', ...createAttemptLimiters(), verifyCpfHandler(options));

  const protectRegistros: RequestHandler = (req, res, next) => {
    if (!isPublic(req)) return next();
    // listagem e exclusão são administrativas: só pela rede local
    if (req.method !== 'POST') {
      res.status(404).json({ error: 'Rota não encontrada.' });
      return;
    }
    if (!hasSession(req)) {
      res.status(401).json({ error: 'Confirme seu CPF para enviar o formulário.' });
      return;
    }
    next();
  };

  return { router, protectRegistros };
}

function verifyCpfHandler({ config, verify }: AcessoOptions): RequestHandler {
  return async (req, res) => {
    const cpf = normalizeCpf(req.body?.cpf);
    if (!cpf) {
      res.status(400).json({ error: 'CPF inválido. Confira os números digitados.' });
      return;
    }
    const autorizado = await verify(cpf).catch((error: unknown) => {
      console.error('Falha na verificação de acesso:', error instanceof Error ? error.message : error);
      return null;
    });
    if (autorizado === null) {
      res.status(503).json({ error: 'Verificação indisponível no momento. Tente de novo.' });
      return;
    }
    if (!autorizado) {
      res.status(403).json({ autorizado: false, error: 'Você não tem acesso a este formulário.' });
      return;
    }
    grantSession(res, config);
    res.json({ autorizado: true });
  };
}

function grantSession(res: Response, config: AcessoConfig): void {
  res.cookie(SESSION_COOKIE, createSessionToken(config.sessionSecret, config.sessionDays), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: config.sessionDays * DAY_MS,
  });
}
