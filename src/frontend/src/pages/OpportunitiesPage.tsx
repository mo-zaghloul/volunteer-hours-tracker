import { useState } from 'react';
import type { FormEvent } from 'react';
import type { OpportunityDto } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/format';
import { emptyOpportunityForm, toOpportunityInput } from '../lib/opportunityForm';
import type { OpportunityForm } from '../lib/opportunityForm';
import { useLoad } from '../lib/useLoad';
import { Field, Status } from '../ui/Field';

/** VHT-52: an NGO posts opportunities and sees its own list. */
export function OpportunitiesPage() {
  const { api } = useAuth();
  const list = useLoad(() => api.get<OpportunityDto[]>('/opportunities/mine'), [api]);
  const [form, setForm] = useState<OpportunityForm>(emptyOpportunityForm);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof OpportunityForm) => (value: string) => setForm({ ...form, [key]: value });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post<OpportunityDto>('/opportunities', toOpportunityInput(form));
      setForm(emptyOpportunityForm);
      list.reload();
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>My opportunities</h1>
      <Status loading={list.loading && !list.data} error={list.error} />
      {list.data?.length === 0 && (
        <p className="empty-state">No opportunities yet. Post your first one below.</p>
      )}
      {list.data && list.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Date</th>
                <th className="num">Places</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.data.map((o) => (
                <tr key={o.id}>
                  <td>{o.title}</td>
                  <td>{formatDateTime(o.date)}</td>
                  <td className="num">{o.places}</td>
                  <td>
                    <a href={`#/opportunities/${o.id}`}>Volunteers and hours</a>{' '}
                    <span className="muted">|</span>{' '}
                    <a href={`#/opportunities/${o.id}/applicants`}>Applicants</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Post an opportunity</h2>
      <form className="panel" onSubmit={submit} noValidate>
        {error && error.issues.length === 0 && <p className="alert alert-error">{error.message}</p>}
        <Field label="Title" error={error?.fieldError('title')}>
          <input value={form.title} onChange={(e) => set('title')(e.target.value)} />
        </Field>
        <Field label="Description" error={error?.fieldError('description')}>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
          />
        </Field>
        <div className="row">
          <Field label="Date and time" error={error?.fieldError('date')}>
            <input
              type="datetime-local"
              value={form.date}
              onChange={(e) => set('date')(e.target.value)}
            />
          </Field>
          <Field label="Places" error={error?.fieldError('places')}>
            <input
              type="number"
              min={1}
              value={form.places}
              onChange={(e) => set('places')(e.target.value)}
            />
          </Field>
        </div>
        <button type="submit" disabled={busy}>
          {busy ? 'Posting…' : 'Post opportunity'}
        </button>
      </form>
    </section>
  );
}
