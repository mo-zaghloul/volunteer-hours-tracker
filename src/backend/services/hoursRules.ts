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

export interface RuleViolation {
  code: string;
  message: string;
}

export interface ConfirmationContext {
  /** APPLIED | ACCEPTED | REJECTED */
  applicationStatus: string;
  /** Calendar day of the opportunity, YYYY-MM-DD. */
  opportunityDay: string;
  /** The day the NGO confirms hours for, YYYY-MM-DD. */
  entryDay: string;
  /** Today, YYYY-MM-DD, from the injected clock. */
  today: string;
  /** The hours the NGO wants to confirm now. */
  hours: number;
  /** Hours already confirmed for this student on this day (all entries add up). */
  alreadyConfirmedHours: number;
}

const violation = (code: string, message: string): RuleViolation => ({ code, message });

/**
 * May the NGO confirm these hours? Returns the first rule that says no, or null.
 * The checks run in a fixed order, so the same input always gives the same error.
 */
export function checkConfirmation(context: ConfirmationContext): RuleViolation | null {
  // VHT-16: only accepted students, only after the activity, only on the opportunity date.
  if (context.applicationStatus !== 'ACCEPTED') {
    return violation(
      'APPLICATION_NOT_ACCEPTED',
      'Hours can only be confirmed for accepted volunteers',
    );
  }
  if (context.opportunityDay > context.today) {
    return violation('ACTIVITY_NOT_HAPPENED', 'Activity has not happened yet');
  }
  if (context.entryDay !== context.opportunityDay) {
    return violation(
      'DATE_NOT_OPPORTUNITY_DATE',
      'Hours can only be confirmed for the date of the opportunity',
    );
  }
  // VHT-15: at most 8 hours per student per day for one opportunity.
  if (roundHours(context.alreadyConfirmedHours + context.hours) > MAX_HOURS_PER_DAY) {
    return violation('DAILY_LIMIT_EXCEEDED', 'Daily limit of 8 hours exceeded');
  }
  return null;
}
