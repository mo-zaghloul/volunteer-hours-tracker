import { Router } from 'express';
import type { Request, RequestHandler } from 'express';
import type { AuthUser } from '@vht/shared';
import { AuthenticationError, NotFoundError } from '../errors';
import type { AuthedRequest } from '../middleware/auth';
import type { ApplicationService } from '../services/applicationService';

/** A path id that is not a positive whole number cannot match anything. */
function parseId(value: unknown): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new NotFoundError('Not found');
  return id;
}

/** The guards run first, so `req.user` is set; this only keeps TypeScript honest. */
function caller(req: Request): AuthUser {
  const user = (req as AuthedRequest).user;
  if (!user) throw new AuthenticationError('Please log in');
  return user;
}

/**
 * The role guards are injected (app.ts passes requireRole('STUDENT') and requireRole('NGO')),
 * so this router does not depend on how auth is implemented. Express 5 forwards thrown errors.
 */
export interface ApplicationGuards {
  requireStudent: RequestHandler;
}

export function createApplicationsRouter(
  service: ApplicationService,
  guards: ApplicationGuards,
): Router {
  const router = Router();

  // VHT-25
  router.post(
    '/opportunities/:opportunityId/applications',
    guards.requireStudent,
    async (req, res) => {
      res.status(201).json(await service.apply(caller(req), parseId(req.params.opportunityId)));
    },
  );

  return router;
}
