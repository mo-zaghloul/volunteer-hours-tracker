import { describe, expect, it } from 'vitest';
import type { FacultyLeaderboardDto } from '@vht/shared';
import { emptyMessage, standingMessage } from '../../../src/frontend/src/lib/leaderboard';

const board = (over: Partial<FacultyLeaderboardDto> = {}): FacultyLeaderboardDto => ({
  faculty: 'Engineering',
  rows: [{ rank: 1, studentId: 1, studentName: 'Aya', hours: 24 }],
  me: null,
  hidden: false,
  ...over,
});

describe('standingMessage (VHT-56)', () => {
  it('shows my rank under the table when I am outside the top 10 (VHT-44)', () => {
    expect(standingMessage(board({ me: { rank: 14, hours: 6, inTopTen: false } }))).toBe(
      'Your rank: 14, 6 hours',
    );
  });

  it('adds no line inside the top 10: the row is highlighted instead', () => {
    expect(standingMessage(board({ me: { rank: 3, hours: 17, inTopTen: true } }))).toBeNull();
  });

  it('invites a student without verified hours to join', () => {
    expect(standingMessage(board())).toBe('Earn verified hours to join the leaderboard');
  });

  it('tells an opted-out student they are hidden (VHT-45)', () => {
    expect(standingMessage(board({ hidden: true }))).toBe('You are hidden from the leaderboard');
  });
});

describe('emptyMessage (VHT-56)', () => {
  it('explains an empty faculty instead of showing an empty table', () => {
    expect(emptyMessage(board({ rows: [] }))).toBe('Nobody in Engineering has verified hours yet');
  });

  it('explains a student registered without a faculty', () => {
    expect(emptyMessage(board({ faculty: null, rows: [] }))).toMatch(/no faculty/);
  });

  it('has nothing to say when there are rows', () => {
    expect(emptyMessage(board())).toBeNull();
  });
});
