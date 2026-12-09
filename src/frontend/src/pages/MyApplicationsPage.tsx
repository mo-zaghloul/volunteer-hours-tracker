import type { ApplicationDto } from '@vht/shared';
import { useAuth } from '../lib/auth';
import { statusLabel } from '../lib/applications';
import { formatDateTime } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { Status } from '../ui/Field';

/** VHT-29: the student's applications with their status, or a message when there are none. */
export function MyApplicationsPage() {
  const { api } = useAuth();
  const applications = useLoad(() => api.get<ApplicationDto[]>('/me/applications'), [api]);

  return (
    <section>
      <h1>My applications</h1>
      <Status loading={applications.loading && !applications.data} error={applications.error} />
      {applications.data?.length === 0 && (
        <p className="empty-state">You have not applied to any opportunity yet.</p>
      )}
      {applications.data && applications.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Opportunity</th>
                <th>Organisation</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {applications.data.map((a) => (
                <tr key={a.id}>
                  <td>{a.opportunityTitle}</td>
                  <td>{a.ngoName}</td>
                  <td>{formatDateTime(a.opportunityDate)}</td>
                  <td>{statusLabel(a.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
