import { z } from 'zod';
import { LEADERBOARD_SIZE } from '@vht/shared';
import type { AuthUser, FacultyLeaderboardDto, LeaderboardOptOutDto } from '@vht/shared';
import { ForbiddenError, ValidationError } from '../errors';
import type { LeaderboardRepository } from '../repositories/leaderboardRepository';
import { confirmedTotal } from './hoursRules';
import { rankByHours } from './leaderboardRules';

const optOutSchema = z.object({ optOut: z.boolean({ message: 'optOut must be true or false' }) });

export class LeaderboardService {
  constructor(private readonly repository: LeaderboardRepository) {}

  /**
   * LEAD-1: a student sees their own faculty (asking for another one is refused, LEAD-4).
   * LEAD-4: a coordinator picks any faculty and gets the same rules, opted-out students hidden too.
   */
  async getFacultyLeaderboard(
    caller: AuthUser,
    requested?: string,
  ): Promise<FacultyLeaderboardDto> {
    if (caller.role === 'COORDINATOR') {
      if (!requested) {
        throw new ValidationError([{ field: 'faculty', message: 'Choose a faculty' }]);
      }
      return this.buildLeaderboard(requested, caller.id);
    }
    const faculty = await this.repository.findStudentFaculty(caller.id);
    if (requested && requested !== faculty) {
      throw new ForbiddenError('Students can only see their own faculty leaderboard');
    }
    if (!faculty) return { faculty: null, rows: [], me: null, hidden: false };
    return this.buildLeaderboard(faculty, caller.id);
  }

  private async buildLeaderboard(
    faculty: string,
    viewerId: number,
  ): Promise<FacultyLeaderboardDto> {
    const students = await this.repository.findFacultyStudents(faculty);
    const hidden = students.some((s) => s.id === viewerId && s.leaderboardOptOut);
    // LEAD-3: opted-out students are removed before ranking, so the others' ranks close the gap.
    const totals = students
      .filter((s) => !s.leaderboardOptOut)
      .map((s) => ({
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
    return { faculty, rows, me, hidden };
  }

  /** LEAD-3: hide or show the student on their faculty leaderboard. */
  async setOptOut(studentId: number, input: unknown): Promise<LeaderboardOptOutDto> {
    const parsed = optOutSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError([{ field: 'optOut', message: 'optOut must be true or false' }]);
    }
    await this.repository.setLeaderboardOptOut(studentId, parsed.data.optOut);
    return parsed.data;
  }
}
