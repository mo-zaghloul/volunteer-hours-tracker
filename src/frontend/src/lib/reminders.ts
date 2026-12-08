import type { ReminderDto } from '@vht/shared';
import { formatDate } from './format';

/** VHT-47: "Beach clean-up, 7 Dec 2026 at 08:00, Alexandria corniche" (date and time are Cairo). */
export function reminderText(reminder: ReminderDto): string {
  const parts = [reminder.title, `${formatDate(reminder.date)} at ${reminder.time}`];
  if (reminder.location) parts.push(reminder.location);
  return parts.join(', ');
}

export interface SettingsForm {
  enabled: boolean;
  leadTimeHours: string;
}

/** VHT-48: the server checks the 1-72 range, so a bad number is sent as is and its message shown. */
export function toSettingsInput(form: SettingsForm) {
  const hours = form.leadTimeHours.trim();
  return { enabled: form.enabled, leadTimeHours: hours === '' ? NaN : Number(hours) };
}
