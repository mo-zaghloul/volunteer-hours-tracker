import type {
  ReminderRepository,
  UpcomingActivity,
} from '../../src/backend/repositories/reminderRepository';

export class InMemoryReminderRepository implements ReminderRepository {
  /** Every application of every student; the repository returns only the ACCEPTED ones. */
  readonly applications: (UpcomingActivity & { studentId: number; status: string })[] = [];

  async findAcceptedActivities(studentId: number): Promise<UpcomingActivity[]> {
    return this.applications.filter((a) => a.studentId === studentId && a.status === 'ACCEPTED');
  }
}
