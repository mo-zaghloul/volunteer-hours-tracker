import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthedRequest } from '../middleware/auth';
import type { LeaderboardService } from '../services/leaderboardService';

export function createLeaderboardRouter(
  service: LeaderboardService,
  requireStudent: RequestHandler,
  requireStudentOrCoordinator: RequestHandler,
): Router {
  const router = Router();

  router.get('/leaderboards/faculty', requireStudentOrCoordinator, async (req, res) => {
    const faculty = typeof req.query.faculty === 'string' ? req.query.faculty.trim() : undefined;
    res.json(
      await service.getFacultyLeaderboard((req as AuthedRequest).user!, faculty || undefined),
    );
  });

  router.put('/me/leaderboard-opt-out', requireStudent, async (req, res) => {
    res.json(await service.setOptOut((req as AuthedRequest).user!.id, req.body));
  });

  return router;
}
