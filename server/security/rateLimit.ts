import type { Request, RequestHandler } from 'express';

interface RateLimitOptions {
  max: number;
  windowMs: number;
  keyOf: (req: Request) => string;
  skip?: (req: Request) => boolean;
  now?: () => number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

/** Janela fixa em memória: suficiente porque o SQLite já exige uma única instância. */
export function createRateLimiter(options: RateLimitOptions): RequestHandler {
  const { max, windowMs, keyOf, skip, now = Date.now } = options;
  const buckets = new Map<string, Bucket>();

  const consume = (key: string, time: number): Bucket => {
    for (const [storedKey, bucket] of buckets) {
      if (bucket.resetAt <= time) buckets.delete(storedKey);
    }
    const bucket = buckets.get(key) ?? { count: 0, resetAt: time + windowMs };
    bucket.count += 1;
    buckets.set(key, bucket);
    return bucket;
  };

  return (req, res, next) => {
    if (skip?.(req)) {
      next();
      return;
    }
    const time = now();
    const bucket = consume(keyOf(req), time);
    if (bucket.count > max) {
      res.set('Retry-After', String(Math.ceil((bucket.resetAt - time) / 1000)));
      res.status(429).json({ error: 'Muitos envios. Aguarde alguns minutos e tente de novo.' });
      return;
    }
    next();
  };
}
