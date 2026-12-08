import { describe, expect, it } from 'vitest';
import { hoursEntryState } from '../../../src/frontend/src/lib/volunteers';

const volunteer = (remainingHours: number) => ({
  applicationId: 1,
  studentId: 2,
  studentName: 'Sara Ali',
  confirmedHours: 8 - remainingHours,
  remainingHours,
});

describe('hoursEntryState (VHT-53)', () => {
  it('allows hours up to what is left today', () => {
    expect(hoursEntryState(volunteer(2))).toEqual({ disabled: false, note: 'Up to 2 today' });
  });

  it('disables the input when nothing is left today', () => {
    expect(hoursEntryState(volunteer(0))).toEqual({ disabled: true, note: 'Daily limit reached' });
  });
});
