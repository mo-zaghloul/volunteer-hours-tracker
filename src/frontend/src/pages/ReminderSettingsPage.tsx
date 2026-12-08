import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { ReminderSettingsDto } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toSettingsInput } from '../lib/reminders';
import type { SettingsForm } from '../lib/reminders';
import { useLoad } from '../lib/useLoad';
import { Field, Status } from '../ui/Field';

/** VHT-57 / VHT-48: reminders on or off, and how many hours before an activity. */
export function ReminderSettingsPage() {
  const { api } = useAuth();
  const saved = useLoad(() => api.get<ReminderSettingsDto>('/me/reminder-settings'), [api]);
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (saved.data) {
      setForm({ enabled: saved.data.enabled, leadTimeHours: String(saved.data.leadTimeHours) });
    }
  }, [saved.data]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    setError(null);
    setDone(false);
    try {
      await api.put<ReminderSettingsDto>('/me/reminder-settings', toSettingsInput(form));
      setDone(true);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Something went wrong'));
    }
  }

  return (
    <section className="narrow">
      <h1>Reminder settings</h1>
      <Status loading={saved.loading} error={saved.error} />
      {form && (
        <form className="panel" onSubmit={submit} noValidate>
          <label className="check">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
            />
            Remind me before my activities
          </label>
          <Field label="How many hours before (1 to 72)" error={error?.fieldError('leadTimeHours')}>
            <input
              type="number"
              min={1}
              max={72}
              value={form.leadTimeHours}
              disabled={!form.enabled}
              onChange={(e) => setForm({ ...form, leadTimeHours: e.target.value })}
            />
          </Field>
          {error && error.issues.length === 0 && <p className="field-error">{error.message}</p>}
          {done && <p className="alert alert-info">Settings saved</p>}
          <button type="submit">Save settings</button>
        </form>
      )}
    </section>
  );
}
