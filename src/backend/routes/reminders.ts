import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthedRequest } from '../middleware/auth';
import type { ReminderService } from '../services/reminderService';

export function createReminderRouter(
  service: ReminderService,
  requireStudent: RequestHandler,
): Router {
  const router = Router();

  router.get('/me/reminders', requireStudent, async (req, res) => {
    res.json(await service.listMyReminders((req as AuthedRequest).user!.id));
  });

  router.get('/me/reminder-settings', requireStudent, async (req, res) => {
    res.json(await service.getSettings((req as AuthedRequest).user!.id));
  });

  router.put('/me/reminder-settings', requireStudent, async (req, res) => {
    res.json(await service.updateSettings((req as AuthedRequest).user!.id, req.body));
  });

  return router;
}
