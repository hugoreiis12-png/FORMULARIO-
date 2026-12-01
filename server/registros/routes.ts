import type { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { RouteGuards } from '../security/guards.ts';
import { buildRegistro } from './buildRegistro.ts';
import { deleteRegistro, insertRegistro, listRegistros } from './repository.ts';
import { parseRegistroPayload } from './validate.ts';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function toPositiveInt(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function handleError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error('Erro na rota de registros:', error);
  res.status(500).json({ error: 'Não foi possível processar o registro.' });
}

export function createRegistrosRouter(
  db: DatabaseSync,
  onCreated: () => void,
  guards: RouteGuards,
): Router {
  const router = Router();

  router.get('/', guards.admin, (req, res) => {
    const page = toPositiveInt(req.query.page, 1);
    const pageSize = Math.min(toPositiveInt(req.query.pageSize, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
    res.json(listRegistros(db, page, pageSize));
  });

  router.post('/', ...guards.submit, (req, res) => {
    const parsed = parseRegistroPayload(req.body);
    if (parsed.ok === false) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const registro = buildRegistro(parsed.payload);
    insertRegistro(db, registro);
    res.status(201).json({ registro });
    onCreated();
  });

  router.delete('/:id', guards.admin, (req, res) => {
    if (!deleteRegistro(db, req.params.id)) {
      res.status(404).json({ error: 'Registro não encontrado.' });
      return;
    }
    res.json({ ok: true });
  });

  router.use(handleError);
  return router;
}
