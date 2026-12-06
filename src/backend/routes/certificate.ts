import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthedRequest } from '../middleware/auth';
import type { CertificateService } from '../services/certificateService';

/** `requireStudent` is injected (app.ts passes requireRole('STUDENT')): NGOs and coordinators get 403. */
export function createCertificateRouter(
  service: CertificateService,
  requireStudent: RequestHandler,
): Router {
  const router = Router();

  router.get('/me/certificate', requireStudent, async (req, res) => {
    res.json(await service.getMyCertificate((req as AuthedRequest).user!.id));
  });

  return router;
}
