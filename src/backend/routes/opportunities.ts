import { Router } from 'express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { OpportunityService, ValidationError } from '../services/opportunityService';

// The auth middleware (VHT-5/6) is expected to set req.user = { id, role }.
type RequestWithUser = Request & { user?: { id: number; role: string } };

/**
- `requireNgo` is injected so this router does not depend on how auth is implemented.
- app.ts passes the real middleware; tests pass a fake one.
 */
export function createOpportunitiesRouter(
  service: OpportunityService,
  requireNgo: RequestHandler,
): Router {
  const router = Router();

  const handle =
    (action: (ngoId: number, req: Request, res: Response) => Promise<void>): RequestHandler =>
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user = (req as RequestWithUser).user;
        if (!user) {
          res.status(401).json({ error: 'UNAUTHORIZED' });
          return;
        }
        await action(user.id, req, res);
      } catch (err) {
        if (err instanceof ValidationError) {
          res.status(400).json({ error: 'VALIDATION_ERROR', issues: err.issues });
          return;
        }
        next(err);
      }
    };

  router.post(
    '/',
    requireNgo,
    handle(async (ngoId, req, res) => {
      const created = await service.create(ngoId, req.body);
      res.status(201).json(created);
    }),
  );

  router.get(
    '/mine',
    requireNgo,
    handle(async (ngoId, _req, res) => {
      res.json(await service.listOwn(ngoId));
    }),
  );

  return router;
}
