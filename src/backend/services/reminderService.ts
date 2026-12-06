import { DEFAULT_REMINDER_LEAD_HOURS } from '@vht/shared';
import type { ReminderDto } from '@vht/shared';
import type { ReminderRepository } from '../repositories/reminderRepository';
import { toCairoDay, toCairoTime } from './dates';
import { isReminderDue } from './reminderRules';

export class ReminderService {
  constructor(
    private readonly repository: ReminderRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** REM-1: in-app reminders for accepted, not cancelled activities starting within the lead time. */
  async listMyReminders(studentId: number): Promise<ReminderDto[]> {
    const now = this.now();
    const activities = await this.repository.findAcceptedActivities(studentId);
    return activities
      .filter((a) => !a.cancelledAt && isReminderDue(a.startsAt, now, DEFAULT_REMINDER_LEAD_HOURS))
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map((a) => ({
        opportunityId: a.opportunityId,
        title: a.title,
        startsAt: a.startsAt.toISOString(),
        date: toCairoDay(a.startsAt),
        time: toCairoTime(a.startsAt),
        location: a.location,
      }));
  }
}
