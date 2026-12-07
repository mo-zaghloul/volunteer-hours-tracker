import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthedRequest } from '../middleware/auth';
import type { LeaderboardService } from '../services/leaderboardService';

export function createLeaderboardRouter(
  service: LeaderboardService,
  requireStudent: RequestHandler,
): Router {
  const router = Router();

  router.get('/leaderboards/faculty', requireStudent, async (req, res) => {
    res.json(await service.getMyFacultyLeaderboard((req as AuthedRequest).user!.id));
  });

  router.put('/me/leaderboard-opt-out', requireStudent, async (req, res) => {
    res.json(await service.setOptOut((req as AuthedRequest).user!.id, req.body));
  });

  return router;
}
