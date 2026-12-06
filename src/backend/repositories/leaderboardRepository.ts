import type { PrismaClient } from '@prisma/client';

export interface LeaderboardStudent {
  id: number;
  name: string;
  leaderboardOptOut: boolean;
  /** Every hours entry of the student, pending and confirmed: the service applies the rule. */
  entries: { hours: number; confirmedAt: Date | null }[];
}

export interface LeaderboardRepository {
  findStudentFaculty(studentId: number): Promise<string | null>;
  findFacultyStudents(faculty: string): Promise<LeaderboardStudent[]>;
  setLeaderboardOptOut(studentId: number, optOut: boolean): Promise<void>;
}

export class PrismaLeaderboardRepository implements LeaderboardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findStudentFaculty(studentId: number): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: studentId },
      select: { faculty: true },
    });
    return user?.faculty ?? null;
  }

  async findFacultyStudents(faculty: string): Promise<LeaderboardStudent[]> {
    const rows = await this.prisma.user.findMany({
      where: { role: 'STUDENT', faculty },
      select: {
        id: true,
        name: true,
        leaderboardOptOut: true,
        applications: { select: { hours: { select: { hours: true, confirmedAt: true } } } },
      },
    });
    return rows.map(({ applications, ...student }) => ({
      ...student,
      entries: applications.flatMap((application) => application.hours),
    }));
  }

  async setLeaderboardOptOut(studentId: number, optOut: boolean): Promise<void> {
    await this.prisma.user.update({
      where: { id: studentId },
      data: { leaderboardOptOut: optOut },
    });
  }
}
