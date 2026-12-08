import { useState } from 'react';
import type { FormEvent } from 'react';
import type { OpportunityDto, VolunteerDto } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateTime, formatHours, todayInCairo } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { hoursEntryState } from '../lib/volunteers';
import { Status } from '../ui/Field';

/** VHT-53: accepted volunteers of one opportunity, and confirming their hours. */
export function VolunteersPage({ opportunityId }: { opportunityId: string }) {
  const { api } = useAuth();
  const volunteers = useLoad(
    () => api.get<VolunteerDto[]>(`/opportunities/${encodeURIComponent(opportunityId)}/volunteers`),
    [api, opportunityId],
  );
  const mine = useLoad(() => api.get<OpportunityDto[]>('/opportunities/mine'), [api]);
  const opportunity = mine.data?.find((o) => String(o.id) === opportunityId);

  return (
    <section>
      <p>
        <a href="#/opportunities">← My opportunities</a>
      </p>
      <h1>{opportunity ? opportunity.title : 'Volunteers'}</h1>
      {opportunity && <p className="muted">{formatDateTime(opportunity.date)}</p>}
      <Status loading={volunteers.loading && !volunteers.data} error={volunteers.error} />
      {volunteers.data?.length === 0 && (
        <p className="empty-state">
          No accepted volunteers yet. They appear here once you accept their applications.
        </p>
      )}
      {volunteers.data && volunteers.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Volunteer</th>
                <th className="num">Confirmed</th>
                <th>Confirm hours</th>
              </tr>
            </thead>
            <tbody>
              {volunteers.data.map((v) => (
                <VolunteerRow key={v.applicationId} volunteer={v} onConfirmed={volunteers.reload} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function VolunteerRow({
  volunteer,
  onConfirmed,
}: {
  volunteer: VolunteerDto;
  onConfirmed: () => void;
}) {
  const { api } = useAuth();
  const [date, setDate] = useState(todayInCairo());
  const [hours, setHours] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const state = hoursEntryState(volunteer);

  async function confirm(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post(`/applications/${volunteer.applicationId}/hours`, {
        date,
        hours: hours.trim() === '' ? NaN : Number(hours),
      });
      setHours('');
      onConfirmed();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>{volunteer.studentName}</td>
      <td className="num">{formatHours(volunteer.confirmedHours)}</td>
      <td>
        <form className="inline-form" onSubmit={confirm} noValidate>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Date"
          />
          <input
            type="number"
            step="0.5"
            min="0.5"
            max={volunteer.remainingHours}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            disabled={state.disabled}
            aria-label="Hours"
            placeholder="Hours"
          />
          <button type="submit" disabled={state.disabled || busy}>
            Confirm
          </button>
        </form>
        <span className={error ? 'field-error' : 'muted small'}>{error ?? state.note}</span>
      </td>
    </tr>
  );
}
