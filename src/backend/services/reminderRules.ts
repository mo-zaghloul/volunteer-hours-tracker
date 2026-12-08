const HOUR_MS = 60 * 60 * 1000;

/**
 * REM-1 / REM-2: a reminder shows from `leadHours` before the start until the activity starts.
 * Calculated when the student opens the app, so no scheduler is needed.
 */
export function isReminderDue(startsAt: Date, now: Date, leadHours: number): boolean {
  const msUntilStart = startsAt.getTime() - now.getTime();
  return msUntilStart > 0 && msUntilStart <= leadHours * HOUR_MS;
}
