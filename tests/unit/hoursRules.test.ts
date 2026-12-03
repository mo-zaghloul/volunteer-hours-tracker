import { describe, expect, it } from 'vitest';
import {
  checkConfirmation,
  confirmedTotal,
  remainingAllowance,
} from '../../src/backend/services/hoursRules';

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

describe('checkConfirmation: 8-hour daily limit (VHT-15)', () => {
  const check = (alreadyConfirmedHours: number, hours: number) =>
    checkConfirmation({ alreadyConfirmedHours, hours });

  it('6 confirmed + 3 more is rejected with the backlog message', () => {
    expect(check(6, 3)).toEqual({
      code: 'DAILY_LIMIT_EXCEEDED',
      message: 'Daily limit of 8 hours exceeded',
    });
  });
  it('6 confirmed + 2 more is accepted (total 8)', () => expect(check(6, 2)).toBeNull());
  it('8.5 hours in one entry is rejected', () =>
    expect(check(0, 8.5)?.code).toBe('DAILY_LIMIT_EXCEEDED'));
  it('decimals do not slip past the cap (7.9 + 0.1 ok, then 8 + 0.1 not)', () => {
    expect(check(7.9, 0.1)).toBeNull();
    expect(check(8, 0.1)?.code).toBe('DAILY_LIMIT_EXCEEDED');
  });
});
