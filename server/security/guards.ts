import type { RequestHandler } from 'express';
import { hasApiKey, requireAdmin, requireSubmitAccess } from './auth.ts';
import type { SecurityConfig } from './config.ts';
import { createRateLimiter } from './rateLimit.ts';

const ANONYMOUS_MAX_PER_WINDOW = 10;
const ANONYMOUS_WINDOW_MS = 10 * 60_000;
const ONE_HOUR_MS = 60 * 60_000;

export interface RouteGuards {
  submit: RequestHandler[];
  admin: RequestHandler;
}

export function createGuards(config: SecurityConfig): RouteGuards {
  const perVisitor = createRateLimiter({
    max: ANONYMOUS_MAX_PER_WINDOW,
    windowMs: ANONYMOUS_WINDOW_MS,
    keyOf: (req) => req.ip ?? 'desconhecido',
    // o Bubble chama de poucos IPs compartilhados: com chave, vale só o teto geral
    skip: hasApiKey,
  });
  const overall = createRateLimiter({
    max: config.maxSubmitsPerHour,
    windowMs: ONE_HOUR_MS,
    keyOf: () => 'todos',
  });

  return {
    submit: [
      requireSubmitAccess(config.apiKey, config.allowAnonymousSubmit),
      perVisitor,
      overall,
    ],
    admin: requireAdmin(config.adminToken),
  };
}
