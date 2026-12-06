import { z } from 'zod';
import {
  DEFAULT_REMINDER_LEAD_HOURS,
  MAX_REMINDER_LEAD_HOURS,
  MIN_REMINDER_LEAD_HOURS,
} from '@vht/shared';
import type { ReminderDto, ReminderSettingsDto } from '@vht/shared';
import { ValidationError } from '../errors';
import type { ReminderRepository } from '../repositories/reminderRepository';
import { toCairoDay, toCairoTime } from './dates';
import { isReminderDue } from './reminderRules';

const RANGE_MESSAGE = `Choose between ${MIN_REMINDER_LEAD_HOURS} and ${MAX_REMINDER_LEAD_HOURS} hours`;

const settingsSchema = z.object({
  enabled: z.boolean({ message: 'enabled must be true or false' }),
  leadTimeHours: z
    .number({ message: RANGE_MESSAGE })
    .int(RANGE_MESSAGE)
    .min(MIN_REMINDER_LEAD_HOURS, RANGE_MESSAGE)
    .max(MAX_REMINDER_LEAD_HOURS, RANGE_MESSAGE),
});

const DEFAULT_SETTINGS: ReminderSettingsDto = {
  enabled: true,
  leadTimeHours: DEFAULT_REMINDER_LEAD_HOURS,
};

export class ReminderService {
  constructor(
    private readonly repository: ReminderRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** REM-1: in-app reminders for accepted, not cancelled activities starting within the lead time. */
  async listMyReminders(studentId: number): Promise<ReminderDto[]> {
    const { enabled, leadTimeHours } = await this.getSettings(studentId);
    if (!enabled) return [];
    const now = this.now();
    const activities = await this.repository.findAcceptedActivities(studentId);
    return activities
      .filter((a) => !a.cancelledAt && isReminderDue(a.startsAt, now, leadTimeHours))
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

  /** REM-2: never opened the settings means on, 24 hours. */
  async getSettings(studentId: number): Promise<ReminderSettingsDto> {
    return (await this.repository.findReminderSettings(studentId)) ?? DEFAULT_SETTINGS;
  }

  /** REM-2: nothing is saved when the input is invalid. */
  async updateSettings(studentId: number, input: unknown): Promise<ReminderSettingsDto> {
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues.map((i) => ({
          field: i.path.map(String).join('.'),
          message: i.message,
        })),
      );
    }
    await this.repository.updateReminderSettings(studentId, parsed.data);
    return parsed.data;
  }
}
