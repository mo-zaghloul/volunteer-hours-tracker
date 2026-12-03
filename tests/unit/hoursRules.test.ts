import { describe, expect, it } from 'vitest';
import { confirmedTotal, remainingAllowance } from '../../src/backend/services/hoursRules';

describe('remainingAllowance (VHT-17)', () => {
  it('6 confirmed hours leave 2', () => expect(remainingAllowance(6)).toBe(2));
  it('8 confirmed hours leave 0, so the hours input is disabled', () =>
    expect(remainingAllowance(8)).toBe(0));
  it('no hours leave the full 8', () => expect(remainingAllowance(0)).toBe(8));
  it('never goes below 0', () => expect(remainingAllowance(9)).toBe(0));
  it('handles decimals without rounding errors', () =>
    expect(remainingAllowance(0.1 + 0.2)).toBe(7.7));
});

describe('confirmedTotal (only confirmed hours count)', () => {
  const at = new Date();
  it('adds confirmed entries and skips pending ones', () => {
    expect(
      confirmedTotal([
        { hours: 4, confirmedAt: at },
        { hours: 3, confirmedAt: null },
        { hours: 1.5, confirmedAt: at },
      ]),
    ).toBe(5.5);
  });
  it('is 0 without entries', () => expect(confirmedTotal([])).toBe(0));
});
