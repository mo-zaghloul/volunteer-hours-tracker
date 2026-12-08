const TIME_ZONE = 'Africa/Cairo';

/** "20 Nov 2026" for an ISO date or instant, shown in Cairo time. */
export function formatDate(iso: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: TIME_ZONE,
  });
}

/** "20 Nov 2026, 08:00" in Cairo time. */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIME_ZONE,
  })}`;
}

/** "1 hour", "6.5 hours" */
export function formatHours(hours: number): string {
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

/** Today's date in Cairo as YYYY-MM-DD (the format POST .../hours expects). */
export function todayInCairo(now: Date = new Date()): string {
  return now.toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}
