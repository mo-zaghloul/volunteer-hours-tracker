import type { ReminderSettingsDto } from '@vht/shared';
import type {
  ReminderRepository,
  UpcomingActivity,
} from '../../src/backend/repositories/reminderRepository';

export class InMemoryReminderRepository implements ReminderRepository {
  /** Every application of every student; the repository returns only the ACCEPTED ones. */
  readonly applications: (UpcomingActivity & { studentId: number; status: string })[] = [];
  /** Students who never saved settings are missing here, like a row with the database defaults. */
  readonly settings = new Map<number, ReminderSettingsDto>();

  async findAcceptedActivities(studentId: number): Promise<UpcomingActivity[]> {
    return this.applications.filter((a) => a.studentId === studentId && a.status === 'ACCEPTED');
  }

  async findReminderSettings(studentId: number): Promise<ReminderSettingsDto | null> {
    return this.settings.get(studentId) ?? null;
  }

  async updateReminderSettings(studentId: number, settings: ReminderSettingsDto): Promise<void> {
    this.settings.set(studentId, settings);
  }
}
