import { Router } from 'express';
import type { Request, RequestHandler } from 'express';
import type { ApplicationDecision, ApplicationStatus, AuthUser } from '@vht/shared';
import { AuthenticationError, NotFoundError, ValidationError } from '../errors';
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

const STATUSES: readonly string[] = ['APPLIED', 'ACCEPTED', 'REJECTED'];

function parseStatus(value: unknown): ApplicationStatus | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'string' && STATUSES.includes(value)) return value as ApplicationStatus;
  throw new ValidationError([
    { field: 'status', message: 'Status must be APPLIED, ACCEPTED or REJECTED' },
  ]);
}

function parseDecision(body: unknown): ApplicationDecision {
  const decision = (body as { decision?: unknown } | undefined)?.decision;
  if (decision === 'ACCEPTED' || decision === 'REJECTED') return decision;
  throw new ValidationError([
    { field: 'decision', message: 'Decision must be ACCEPTED or REJECTED' },
  ]);
}

/**
 * The role guards are injected (app.ts passes requireRole('STUDENT') and requireRole('NGO')),
 * so this router does not depend on how auth is implemented. Express 5 forwards thrown errors.
 */
export interface ApplicationGuards {
  requireStudent: RequestHandler;
  requireNgo: RequestHandler;
}

export function createApplicationsRouter(
  service: ApplicationService,
  guards: ApplicationGuards,
): Router {
  const router = Router();

  // VHT-25: the list a student applies from
  router.get('/opportunities/open', guards.requireStudent, async (req, res) => {
    res.json(await service.listOpen(caller(req)));
  });

  // VHT-25
  router.post(
    '/opportunities/:opportunityId/applications',
    guards.requireStudent,
    async (req, res) => {
      res.status(201).json(await service.apply(caller(req), parseId(req.params.opportunityId)));
    },
  );

  // VHT-27, VHT-28: the NGO sees the applicants of its own opportunity
  router.get('/opportunities/:opportunityId/applications', guards.requireNgo, async (req, res) => {
    res.json(
      await service.listApplicants(
        caller(req),
        parseId(req.params.opportunityId),
        parseStatus(req.query.status),
      ),
    );
  });

  // VHT-27 (accept), VHT-28 (reject)
  router.post('/applications/:applicationId/decision', guards.requireNgo, async (req, res) => {
    res.json(
      await service.decide(caller(req), parseId(req.params.applicationId), parseDecision(req.body)),
    );
  });

  // VHT-29
  router.get('/me/applications', guards.requireStudent, async (req, res) => {
    res.json(await service.listMine(caller(req)));
  });

  return router;
}
