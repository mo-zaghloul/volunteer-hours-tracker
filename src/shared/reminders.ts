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

/** REM-2: the allowed lead time range. */
export const MIN_REMINDER_LEAD_HOURS = 1;
export const MAX_REMINDER_LEAD_HOURS = 72;

/** GET / PUT /api/me/reminder-settings. Never opened: on, 24 hours. */
export interface ReminderSettingsDto {
  enabled: boolean;
  leadTimeHours: number;
}
