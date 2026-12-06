import type { PrismaClient } from '@prisma/client';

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
}
