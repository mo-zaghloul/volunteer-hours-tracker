import type { OpenOpportunityDto } from '@vht/shared';
import { placesText, statusLabel } from '../lib/applications';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { ApplyButton } from '../ui/ApplyButton';
import { Status } from '../ui/Field';

/** VHT-25: upcoming opportunities a student can apply to. */
export function FindOpportunitiesPage() {
  const { api } = useAuth();
  const list = useLoad(() => api.get<OpenOpportunityDto[]>('/opportunities/open'), [api]);

  return (
    <section>
      <h1>Find opportunities</h1>
      <Status loading={list.loading && !list.data} error={list.error} />
      {list.data?.length === 0 && (
        <p className="empty-state">No upcoming opportunities right now. Check again soon.</p>
      )}
      {list.data && list.data.length > 0 && (
        <ul className="opportunity-list">
          {list.data.map((o) => (
            <li key={o.id} className="panel opportunity">
              <div>
                <h2>{o.title}</h2>
                <p className="muted">
                  {o.ngoName}, {formatDateTime(o.date)}
                </p>
                <p>{o.description}</p>
              </div>
              <div className="opportunity-action">
                {o.placesLeft > 0 && (
                  <span className="muted small">{placesText(o.placesLeft, o.places)}</span>
                )}
                {o.myStatus ? (
                  <strong>{statusLabel(o.myStatus)}</strong>
                ) : (
                  <ApplyButton opportunityId={o.id} isFull={o.placesLeft === 0} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
