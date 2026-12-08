import type { ProfileRepository, HourRow } from '../repositories/profileRepository';

export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

/** VHT-19's key rule: only confirmed hours count. Round to avoid float drift (0.1 + 0.2 issues). */
export function verifiedTotal(rows: readonly HourRow[]): number {
  const total = rows.reduce((sum, r) => (r.confirmedAt ? sum + r.hours : sum), 0);
  return Math.round(total * 100) / 100;
}

export interface HistoryEntry {
  opportunityTitle: string;
  organisationName: string;
  date: string; // YYYY-MM-DD
  hours: number;
}

/** VHT-20: confirmed entries only, newest first. */
export function toHistory(rows: readonly HourRow[]): HistoryEntry[] {
  return rows
    .filter((r) => r.confirmedAt !== null)
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .map((r) => ({
      opportunityTitle: r.opportunityTitle,
      organisationName: r.organisationName,
      date: r.date.toISOString().slice(0, 10),
      hours: r.hours,
    }));
}

export function createProfileService(repo: ProfileRepository) {
  return {
    /** VHT-19 */
    async getMyProfile(studentId: number) {
      const user = await repo.getUserById(studentId);
      if (!user) throw new NotFoundError();
      const rows = await repo.getHoursForStudent(studentId);
      return { user, verifiedTotalHours: verifiedTotal(rows) };
    },

    /** VHT-20 */
    async getMyHistory(studentId: number) {
      const rows = await repo.getHoursForStudent(studentId);
      return toHistory(rows);
    },

    /** VHT-21: coordinator looks up any student by email, read-only. */
    async lookupStudent(email: string) {
      const user = await repo.getUserByEmail(email);
      if (!user || user.role !== 'STUDENT') throw new NotFoundError();
      const rows = await repo.getHoursForStudent(user.id);
      return {
        user,
        verifiedTotalHours: verifiedTotal(rows),
        history: toHistory(rows),
      };
    },
  };
}
