import { Router } from 'express';
import type { RequestHandler } from 'express';
import { NotFoundError } from '../errors';
import type { ConfirmHoursInput, HoursService } from '../services/hoursService';

/** A path id that is not a positive whole number cannot match anything. */
function parseId(value: unknown): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new NotFoundError('Not found');
  return id;
}

/**
 * `requireNgo` is injected (app.ts passes requireRole('NGO'), tests use the real guard too),
 * so this router does not depend on how auth is implemented. Express 5 forwards thrown errors.
 */
export function createHoursRouter(service: HoursService, requireNgo: RequestHandler): Router {
  const router = Router();

  router.get('/opportunities/:opportunityId/volunteers', requireNgo, async (req, res) => {
    res.json(await service.listVolunteers(parseId(req.params.opportunityId)));
  });

  router.post('/applications/:applicationId/hours', requireNgo, async (req, res) => {
    const record = await service.confirmHours(
      parseId(req.params.applicationId),
      req.body as ConfirmHoursInput,
    );
    res.status(201).json(record);
  });

  return router;
}
