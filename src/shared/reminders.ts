/** REM-1: reminders show this many hours before an activity unless the student changes it (REM-2). */
export const DEFAULT_REMINDER_LEAD_HOURS = 24;

/** GET /api/me/reminders: one upcoming activity the student was accepted for. */
export interface ReminderDto {
  opportunityId: number;
  title: string;
  startsAt: string; // ISO 8601
  date: string; // YYYY-MM-DD (Cairo)
  time: string; // HH:mm (Cairo)
  location: string | null;
}
