import { describe, expect, it } from 'vitest';
import { rankByHours } from '../../src/backend/services/leaderboardRules';

const ranksOf = (hours: number[]) =>
  rankByHours(hours.map((h, i) => ({ hours: h, name: `Student ${i}` }))).map((r) => r.rank);

describe('rankByHours (LEAD-1)', () => {
  it.each([
    [
      [24, 16, 8],
      [1, 2, 3],
    ],
    [
      [24, 16, 16, 8],
      [1, 2, 2, 4],
    ],
    [
      [8, 8, 8],
      [1, 1, 1],
    ],
    [
      [8, 24, 16],
      [1, 2, 3],
    ],
  ])('hours %j get ranks %j', (hours, ranks) => {
    expect(ranksOf(hours)).toEqual(ranks);
  });

  it('leaves out students with 0 verified hours', () => {
    expect(ranksOf([5, 0])).toEqual([1]);
  });

  it('lists equal hours by name so the order is stable', () => {
    const ranked = rankByHours([
      { hours: 4, name: 'Omar' },
      { hours: 4, name: 'Aya' },
    ]);
    expect(ranked.map((r) => r.item.name)).toEqual(['Aya', 'Omar']);
  });
});
