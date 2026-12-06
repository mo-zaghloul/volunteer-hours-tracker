/** LEAD-1: only the top 10 students of a faculty are listed. */
export const LEADERBOARD_SIZE = 10;

export interface LeaderboardRowDto {
  /** Equal hours share a rank: 24, 16, 16, 8 gives 1, 2, 2, 4. */
  rank: number;
  studentId: number;
  studentName: string;
  hours: number;
}

/** GET /api/leaderboards/faculty. `rows` is empty when nobody in the faculty has verified hours. */
export interface FacultyLeaderboardDto {
  /** null when the student registered without a faculty. */
  faculty: string | null;
  rows: LeaderboardRowDto[];
}
