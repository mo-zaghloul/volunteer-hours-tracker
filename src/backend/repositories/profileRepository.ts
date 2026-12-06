import type { PrismaClient } from '@prisma/client';

export interface HourRow {
  hours: number;
  confirmedAt: Date | null;
  date: Date;
  opportunityTitle: string;
  organisationName: string;
}

export interface StudentUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface ProfileRepository {
  getUserById(id: number): Promise<StudentUser | null>;
  getUserByEmail(email: string): Promise<StudentUser | null>;
  getHoursForStudent(studentId: number): Promise<HourRow[]>;
}

/** Real implementation, backed by Prisma. */
export function createPrismaProfileRepository(prisma: PrismaClient): ProfileRepository {
  return {
    async getUserById(id) {
      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) return null;
      return { id: user.id, name: user.name, email: user.email, role: user.role };
    },

    async getUserByEmail(email) {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) return null;
      return { id: user.id, name: user.name, email: user.email, role: user.role };
    },

    async getHoursForStudent(studentId) {
      const applications = await prisma.application.findMany({
        where: { studentId },
        include: { opportunity: { include: { ngo: true } }, hours: true },
      });

      const rows: HourRow[] = [];
      for (const app of applications) {
        for (const h of app.hours) {
          rows.push({
            hours: h.hours,
            confirmedAt: h.confirmedAt,
            date: h.date,
            opportunityTitle: app.opportunity.title,
            organisationName: app.opportunity.ngo.name,
          });
        }
      }
      return rows;
    },
  };
}

/** In-memory fake for unit tests — same convention as userRepository's test helper. */
export function createInMemoryProfileRepository(
  users: StudentUser[],
  hoursByStudentId: Record<number, HourRow[]>,
): ProfileRepository {
  return {
    async getUserById(id) {
      return users.find((u) => u.id === id) ?? null;
    },
    async getUserByEmail(email) {
      return users.find((u) => u.email === email) ?? null;
    },
    async getHoursForStudent(studentId) {
      return hoursByStudentId[studentId] ?? [];
    },
  };
}
