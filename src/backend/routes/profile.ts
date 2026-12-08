import { Router } from 'express';
import type { Role } from '@vht/shared';
import type { AuthedRequest } from '../middleware/auth';
import { NotFoundError } from '../services/profileService';
import type { createProfileService } from '../services/profileService';

/** `requireRole` is injected so this router doesn't need to know how auth is wired. */
export function createProfileRouter(
  service: ReturnType<typeof createProfileService>,
  requireRole: (...roles: Role[]) => import('express').RequestHandler,
) {
  const router = Router();

  router.get('/me/profile', requireRole('STUDENT'), async (req, res, next) => {
    try {
      const studentId = (req as AuthedRequest).user!.id;
      const result = await service.getMyProfile(studentId);
      res.json(result);
    } catch (err) {
      if (err instanceof NotFoundError) {
        res.status(404).json({ error: 'NOT_FOUND', message: err.message });
        return;
      }
      next(err);
    }
  });

  router.get('/me/history', requireRole('STUDENT'), async (req, res, next) => {
    try {
      const studentId = (req as AuthedRequest).user!.id;
      const result = await service.getMyHistory(studentId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/students/lookup', requireRole('COORDINATOR'), async (req, res, next) => {
    try {
      const email = String(req.query.email ?? '');
      if (!email) {
        res.status(400).json({ error: 'VALIDATION_FAILED', message: 'email is required' });
        return;
      }
      const result = await service.lookupStudent(email);
      res.json(result);
    } catch (err) {
      if (err instanceof NotFoundError) {
        res.status(404).json({ error: 'NOT_FOUND', message: err.message });
        return;
      }
      next(err);
    }
  });

  return router;
}
