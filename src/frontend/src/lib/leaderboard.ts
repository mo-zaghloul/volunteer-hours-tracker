import type { FacultyLeaderboardDto } from '@vht/shared';

/** VHT-44 / VHT-45: the line under the table about the signed-in student. null = nothing to add. */
export function standingMessage(board: FacultyLeaderboardDto): string | null {
  if (board.hidden) return 'You are hidden from the leaderboard';
  if (!board.me) return 'Earn verified hours to join the leaderboard';
  if (board.me.inTopTen) return null; // the row itself is highlighted
  return `Your rank: ${board.me.rank}, ${board.me.hours} hours`;
}

/** VHT-43: what to show instead of an empty table. null = there are rows. */
export function emptyMessage(board: FacultyLeaderboardDto): string | null {
  if (board.faculty === null)
    return 'Your account has no faculty, so there is no leaderboard for you yet';
  if (board.rows.length === 0) return `Nobody in ${board.faculty} has verified hours yet`;
  return null;
}
