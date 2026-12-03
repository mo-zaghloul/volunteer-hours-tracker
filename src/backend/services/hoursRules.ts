import { MAX_HOURS_PER_DAY } from '@vht/shared';
import type { HoursEntry } from '../repositories/hoursRepository';

/** Hours are decimals (1.5 is valid); round so 0.1 + 0.2 never breaks the 8-hour cap. */
export const roundHours = (hours: number): number => Math.round(hours * 100) / 100;

/** The key rule: only hours confirmed by the NGO count. Pending hours (confirmedAt = null) never do. */
export const confirmedTotal = (
  entries: readonly Pick<HoursEntry, 'hours' | 'confirmedAt'>[],
): number => roundHours(entries.reduce((sum, e) => (e.confirmedAt ? sum + e.hours : sum), 0));

/** VHT-17: hours the NGO can still confirm for this volunteer today (never below 0). */
export const remainingAllowance = (confirmedHours: number): number =>
  Math.max(0, roundHours(MAX_HOURS_PER_DAY - confirmedHours));

/** YYYY-MM-DD of a Date, in UTC. The time-zone decision (Cairo is UTC+2) is open, see decisions.md. */
export const toDay = (value: Date): string => value.toISOString().slice(0, 10);
