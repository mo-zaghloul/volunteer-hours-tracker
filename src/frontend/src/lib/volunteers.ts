import type { VolunteerDto } from '@vht/shared';

export interface HoursEntryState {
  disabled: boolean;
  /** Shown next to the input. */
  note: string;
}

/** VHT-53: the hours input follows the remaining daily allowance the server computed. */
export function hoursEntryState(volunteer: VolunteerDto): HoursEntryState {
  if (volunteer.remainingHours <= 0) return { disabled: true, note: 'Daily limit reached' };
  return { disabled: false, note: `Up to ${volunteer.remainingHours} today` };
}
