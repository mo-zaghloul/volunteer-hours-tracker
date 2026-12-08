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

const valid = {
  applicationStatus: 'ACCEPTED',
  opportunityDay: '2026-12-05',
  entryDay: '2026-12-05',
  today: '2026-12-06',
  hours: 4,
  alreadyConfirmedHours: 0,
};

describe('checkConfirmation: 8-hour daily limit (VHT-15)', () => {
  const check = (alreadyConfirmedHours: number, hours: number) =>
    checkConfirmation({ ...valid, alreadyConfirmedHours, hours });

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

describe('checkConfirmation: impossible confirmations (VHT-16)', () => {
  it('accepts a valid confirmation', () => expect(checkConfirmation(valid)).toBeNull());

  it('refuses a future activity with "Activity has not happened yet"', () => {
    expect(
      checkConfirmation({ ...valid, opportunityDay: '2026-12-07', entryDay: '2026-12-07' }),
    ).toEqual({ code: 'ACTIVITY_NOT_HAPPENED', message: 'Activity has not happened yet' });
  });

  it('allows an activity that takes place today (decision to confirm with the PO)', () => {
    expect(
      checkConfirmation({ ...valid, opportunityDay: '2026-12-06', entryDay: '2026-12-06' }),
    ).toBeNull();
  });

  it.each(['APPLIED', 'REJECTED'])('refuses a student whose application is %s', (status) => {
    expect(checkConfirmation({ ...valid, applicationStatus: status })?.code).toBe(
      'APPLICATION_NOT_ACCEPTED',
    );
  });

  it('refuses a date other than the opportunity date', () => {
    expect(checkConfirmation({ ...valid, entryDay: '2026-12-04' })?.code).toBe(
      'DATE_NOT_OPPORTUNITY_DATE',
    );
  });

  it('checks run in a fixed order: status, then future, then date, then the cap', () => {
    const everythingWrong = {
      ...valid,
      applicationStatus: 'REJECTED',
      opportunityDay: '2026-12-07',
      entryDay: '2026-12-01',
      alreadyConfirmedHours: 8,
    };
    expect(checkConfirmation(everythingWrong)?.code).toBe('APPLICATION_NOT_ACCEPTED');
    expect(checkConfirmation({ ...everythingWrong, applicationStatus: 'ACCEPTED' })?.code).toBe(
      'ACTIVITY_NOT_HAPPENED',
    );
  });
});
