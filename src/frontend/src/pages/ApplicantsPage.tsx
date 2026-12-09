import { useState } from 'react';
import type { ApplicationDto } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { canDecide, statusLabel } from '../lib/applications';
import { useLoad } from '../lib/useLoad';
import { Status } from '../ui/Field';

/** VHT-27, VHT-28: the applicants of one opportunity; the NGO accepts or rejects them. */
export function ApplicantsPage({ opportunityId }: { opportunityId: string }) {
  const { api } = useAuth();
  const applicants = useLoad(
    () =>
      api.get<ApplicationDto[]>(`/opportunities/${encodeURIComponent(opportunityId)}/applications`),
    [api, opportunityId],
  );
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  async function decide(applicationId: number, decision: 'ACCEPTED' | 'REJECTED') {
    setBusyId(applicationId);
    setError(null);
    try {
      await api.post(`/applications/${applicationId}/decision`, { decision });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong'); // e.g. "No places left"
    } finally {
      setBusyId(null);
      applicants.reload();
    }
  }

  return (
    <section>
      <p>
        <a href="#/opportunities">Back to my opportunities</a>
      </p>
      <h1>Applicants</h1>
      <Status loading={applicants.loading && !applicants.data} error={applicants.error} />
      {error && <p className="alert alert-error">{error}</p>}
      {applicants.data?.length === 0 && <p className="empty-state">Nobody has applied yet.</p>}
      {applicants.data && applicants.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {applicants.data.map((a) => (
                <tr key={a.id}>
                  <td>{a.studentName}</td>
                  <td>{statusLabel(a.status)}</td>
                  <td>
                    {canDecide(a.status) && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => decide(a.id, 'ACCEPTED')}
                        >
                          Accept
                        </button>{' '}
                        <button
                          type="button"
                          disabled={busyId === a.id}
                          onClick={() => decide(a.id, 'REJECTED')}
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
