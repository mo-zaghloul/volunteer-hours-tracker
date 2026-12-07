import { LEADERBOARD_SIZE } from '@vht/shared';
import type { FacultyLeaderboardDto } from '@vht/shared';
import type { LeaderboardRepository } from '../repositories/leaderboardRepository';
import { confirmedTotal } from './hoursRules';
import { rankByHours } from './leaderboardRules';

export class LeaderboardService {
  constructor(private readonly repository: LeaderboardRepository) {}

  /** LEAD-1: the leaderboard of the signed-in student's own faculty. */
  async getMyFacultyLeaderboard(studentId: number): Promise<FacultyLeaderboardDto> {
    const faculty = await this.repository.findStudentFaculty(studentId);
    if (!faculty) return { faculty: null, rows: [], me: null };
    return this.buildLeaderboard(faculty, studentId);
  }

  private async buildLeaderboard(
    faculty: string,
    viewerId: number,
  ): Promise<FacultyLeaderboardDto> {
    const students = await this.repository.findFacultyStudents(faculty);
    const totals = students.map((s) => ({
      id: s.id,
      name: s.name,
      hours: confirmedTotal(s.entries),
    }));
    const ranked = rankByHours(totals);
    const rows = ranked.slice(0, LEADERBOARD_SIZE).map(({ rank, item }) => ({
      rank,
      studentId: item.id,
      studentName: item.name,
      hours: item.hours,
    }));
    const position = ranked.findIndex(({ item }) => item.id === viewerId);
    const me =
      position === -1
        ? null
        : {
            rank: ranked[position].rank,
            hours: ranked[position].item.hours,
            inTopTen: position < LEADERBOARD_SIZE,
          };
    return { faculty, rows, me };
  }
}
