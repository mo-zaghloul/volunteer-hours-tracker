import { Router } from 'express';
import type { RequestHandler } from 'express';
import { AuthenticationError } from '../errors';
import type { AuthedRequest } from '../middleware/auth';
import type { AuthService } from '../services/authService';

export function createAuthRouter(auth: AuthService, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      res.status(201).json(await auth.register(req.body));
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      res.json(await auth.login(req.body));
    } catch (error) {
      next(error);
    }
  });

  /** Who am I? The frontend uses this to pick the right home page after a reload. */
  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const caller = (req as AuthedRequest).user;
      if (!caller) throw new AuthenticationError('Not logged in');
      res.json(await auth.getUser(caller.id));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
