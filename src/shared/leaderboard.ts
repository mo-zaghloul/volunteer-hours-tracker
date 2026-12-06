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
  /**
   * LEAD-2: the viewer's own standing. `inTopTen` true means their row is in `rows` (highlight it);
   * false means show "Your rank: 14, 6 hours" under the table. null means no verified hours yet.
   */
  me: { rank: number; hours: number; inTopTen: boolean } | null;
  /** LEAD-3: true when the viewer opted out: show "You are hidden" with a way to opt back in. */
  hidden: boolean;
}

/** PUT /api/me/leaderboard-opt-out (LEAD-3). */
export interface LeaderboardOptOutDto {
  optOut: boolean;
}
