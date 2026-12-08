import type { PrismaClient } from '@prisma/client';
import type { ReminderSettingsDto } from '@vht/shared';

export interface UpcomingActivity {
  opportunityId: number;
  title: string;
  startsAt: Date;
  location: string | null;
  /** Set when the organisation cancelled the activity. */
  cancelledAt: Date | null;
}

export interface ReminderRepository {
  /** Activities the student was ACCEPTED for (pending and rejected applications are left out). */
  findAcceptedActivities(studentId: number): Promise<UpcomingActivity[]>;
  /** REM-2: the database defaults are on and 24 hours, so a new student needs no row changes. */
  findReminderSettings(studentId: number): Promise<ReminderSettingsDto | null>;
  updateReminderSettings(studentId: number, settings: ReminderSettingsDto): Promise<void>;
}

export class PrismaReminderRepository implements ReminderRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAcceptedActivities(studentId: number): Promise<UpcomingActivity[]> {
    const rows = await this.prisma.application.findMany({
      where: { studentId, status: 'ACCEPTED' },
      select: {
        opportunity: {
          select: { id: true, title: true, date: true, location: true, cancelledAt: true },
        },
      },
    });
    return rows.map(({ opportunity: o }) => ({
      opportunityId: o.id,
      title: o.title,
      startsAt: o.date,
      location: o.location,
      cancelledAt: o.cancelledAt,
    }));
  }

  async findReminderSettings(studentId: number): Promise<ReminderSettingsDto | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: studentId },
      select: { remindersEnabled: true, reminderLeadTimeHours: true },
    });
    return user && { enabled: user.remindersEnabled, leadTimeHours: user.reminderLeadTimeHours };
  }

  async updateReminderSettings(studentId: number, settings: ReminderSettingsDto): Promise<void> {
    await this.prisma.user.update({
      where: { id: studentId },
      data: { remindersEnabled: settings.enabled, reminderLeadTimeHours: settings.leadTimeHours },
    });
  }
}
