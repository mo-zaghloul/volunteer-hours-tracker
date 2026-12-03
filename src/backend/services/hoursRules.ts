import type { HoursEntry } from '../repositories/hoursRepository';

/** Hours are decimals (1.5 is valid); round so 0.1 + 0.2 never breaks the 8-hour cap. */
export const roundHours = (hours: number): number => Math.round(hours * 100) / 100;

/** The key rule: only hours confirmed by the NGO count. Pending hours (confirmedAt = null) never do. */
export const confirmedTotal = (
  entries: readonly Pick<HoursEntry, 'hours' | 'confirmedAt'>[],
): number => roundHours(entries.reduce((sum, e) => (e.confirmedAt ? sum + e.hours : sum), 0));
