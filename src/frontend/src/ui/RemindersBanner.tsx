import type { ReminderDto } from '@vht/shared';
import { useAuth } from '../lib/auth';
import { reminderText } from '../lib/reminders';
import { useLoad } from '../lib/useLoad';

/** VHT-47: shown to students on every page when an accepted activity is within their lead time. */
export function RemindersBanner() {
  const { api } = useAuth();
  const reminders = useLoad(() => api.get<ReminderDto[]>('/me/reminders'), [api]);
  if (!reminders.data || reminders.data.length === 0) return null;

  return (
    <div className="reminders no-print" role="status">
      <div>
        <strong>
          {reminders.data.length === 1 ? 'Your next activity' : 'Your next activities'}
        </strong>
        <ul>
          {reminders.data.map((r) => (
            <li key={r.opportunityId}>{reminderText(r)}</li>
          ))}
        </ul>
        <a className="small" href="#/reminders">
          Change reminder settings
        </a>
      </div>
    </div>
  );
}
