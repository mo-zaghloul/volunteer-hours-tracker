import { useAuth } from '../lib/auth';
import type { HistoryEntryDto, ProfileDto } from '../lib/profile';
import { useLoad } from '../lib/useLoad';
import { Status } from '../ui/Field';
import { HistoryTable, Stamp } from '../ui/HistoryTable';

/** The student's verified total and history (VHT-19, VHT-20). */
export function ProfilePage() {
  const { api } = useAuth();
  const profile = useLoad(() => api.get<ProfileDto>('/me/profile'), [api]);
  const history = useLoad(() => api.get<HistoryEntryDto[]>('/me/history'), [api]);

  return (
    <section>
      <h1>My profile</h1>
      <Status loading={profile.loading} error={profile.error ?? history.error} />
      {profile.data && (
        <div className="summary">
          <Stamp hours={profile.data.verifiedTotalHours} />
          <p>
            Only hours an organisation has confirmed count here. Pending hours appear once they are
            confirmed.
          </p>
        </div>
      )}
      <h2>History</h2>
      {history.data && <HistoryTable history={history.data} />}
    </section>
  );
}
