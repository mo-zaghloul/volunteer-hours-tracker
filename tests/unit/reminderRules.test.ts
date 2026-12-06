import { describe, expect, it } from 'vitest';
import { isReminderDue } from '../../src/backend/services/reminderRules';

const now = new Date('2026-12-06T08:00:00Z');
const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000);

describe('isReminderDue (REM-1)', () => {
  it.each([
    [23, true],
    [24, true], // exactly at the lead time
    [24.01, false],
    [72, false],
    [0.5, true],
    [0, false], // started now
    [-1, false], // already started
  ])('activity in %s hours with a 24-hour lead time -> %s', (hours, due) => {
    expect(isReminderDue(inHours(hours), now, 24)).toBe(due);
  });
});
