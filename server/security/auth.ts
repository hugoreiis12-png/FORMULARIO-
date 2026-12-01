import crypto from 'node:crypto';
import type { Request, RequestHandler } from 'express';

const API_KEY_HEADER = 'x-api-key';
const BEARER_PREFIX = 'Bearer ';

function digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value).digest();
}

/** Comparação em tempo constante; os digests igualam os tamanhos. */
function matches(received: string, expected: string): boolean {
  return crypto.timingSafeEqual(digest(received), digest(expected));
}

export function hasApiKey(req: Request): boolean {
  return req.get(API_KEY_HEADER) !== undefined;
}

/** Chave errada é sempre recusada; sem chave, só passa se o formulário público estiver ligado. */
export function requireSubmitAccess(apiKey?: string, allowAnonymous = false): RequestHandler {
  return (req, res, next) => {
    const received = req.get(API_KEY_HEADER);
    const authorized =
      received === undefined ? allowAnonymous : Boolean(apiKey) && matches(received, apiKey!);
    if (!authorized) {
      res.status(401).json({ error: 'Envio não autorizado.' });
      return;
    }
    next();
  };
}

export function requireAdmin(adminToken?: string): RequestHandler {
  return (req, res, next) => {
    if (!adminToken) {
      res.status(403).json({ error: 'Acesso administrativo desativado.' });
      return;
    }
    const header = req.get('authorization') ?? '';
    const received = header.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length) : '';
    if (!matches(received, adminToken)) {
      res.status(401).json({ error: 'Token de administrador inválido.' });
      return;
    }
    next();
  };
}
