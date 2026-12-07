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
    if (!faculty) return { faculty: null, rows: [] };
    return this.buildLeaderboard(faculty);
  }

  private async buildLeaderboard(faculty: string): Promise<FacultyLeaderboardDto> {
    const students = await this.repository.findFacultyStudents(faculty);
    const totals = students.map((s) => ({
      id: s.id,
      name: s.name,
      hours: confirmedTotal(s.entries),
    }));
    const rows = rankByHours(totals)
      .slice(0, LEADERBOARD_SIZE)
      .map(({ rank, item }) => ({
        rank,
        studentId: item.id,
        studentName: item.name,
        hours: item.hours,
      }));
    return { faculty, rows };
  }
}
