import type {
  LeaderboardRepository,
  LeaderboardStudent,
} from '../../src/backend/repositories/leaderboardRepository';
import type { InMemoryCertificateRepository } from './inMemoryCertificateRepository';
import type { InMemoryUserRepository } from './inMemoryUserRepository';

/** Reads students from the user repository and hours from the certificate repository's entries. */
export class InMemoryLeaderboardRepository implements LeaderboardRepository {
  readonly optedOut = new Set<number>();

  constructor(
    private readonly users: InMemoryUserRepository,
    private readonly hours: InMemoryCertificateRepository,
  ) {}

  async findStudentFaculty(studentId: number): Promise<string | null> {
    return this.users.items.find((u) => u.id === studentId)?.faculty ?? null;
  }

  async findFacultyStudents(faculty: string): Promise<LeaderboardStudent[]> {
    return this.users.items
      .filter((u) => u.role === 'STUDENT' && u.faculty === faculty)
      .map((u) => ({
        id: u.id,
        name: u.name,
        leaderboardOptOut: this.optedOut.has(u.id),
        entries: this.hours.entries.filter((e) => e.studentId === u.id),
      }));
  }

  async setLeaderboardOptOut(studentId: number, optOut: boolean): Promise<void> {
    if (optOut) this.optedOut.add(studentId);
    else this.optedOut.delete(studentId);
  }
}
