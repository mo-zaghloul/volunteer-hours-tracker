import { useState } from 'react';
import type { FormEvent } from 'react';
import type { FacultyLeaderboardDto } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatHours } from '../lib/format';
import { emptyMessage, standingMessage } from '../lib/leaderboard';
import { useLoad } from '../lib/useLoad';
import { Status } from '../ui/Field';

/**
 * VHT-56: students see their own faculty (VHT-43..45);
 * coordinators pick any faculty through ?faculty= (VHT-46).
 */
export function LeaderboardPage({ faculty }: { faculty: string }) {
  const { api, user } = useAuth();
  const isCoordinator = user?.role === 'COORDINATOR';
  const path = faculty
    ? `/leaderboards/faculty?faculty=${encodeURIComponent(faculty)}`
    : '/leaderboards/faculty';
  const board = useLoad(
    () =>
      isCoordinator && !faculty ? Promise.resolve(null) : api.get<FacultyLeaderboardDto>(path),
    [api, path, isCoordinator, faculty],
  );

  return (
    <section>
      <h1>{board.data?.faculty ? `${board.data.faculty} leaderboard` : 'Leaderboard'}</h1>
      {isCoordinator && <FacultyPicker current={faculty} />}
      <Status loading={board.loading} error={board.error} />
      {board.data && <Board board={board.data} viewerId={user?.id} />}
      {board.data && !isCoordinator && <Standing board={board.data} onChange={board.reload} />}
    </section>
  );
}

function Board({ board, viewerId }: { board: FacultyLeaderboardDto; viewerId?: number }) {
  const empty = emptyMessage(board);
  if (empty) return <p className="empty-state">{empty}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Student</th>
            <th className="num">Verified hours</th>
          </tr>
        </thead>
        <tbody>
          {board.rows.map((row) => (
            <tr
              key={row.studentId}
              className={row.studentId === viewerId ? 'highlight' : undefined}
            >
              <td>
                <span className={row.rank <= 3 ? 'rank podium' : 'rank'}>{row.rank}</span>
              </td>
              <td>{row.studentName}</td>
              <td className="num">{formatHours(row.hours)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** VHT-44 line about me, and VHT-45 hide / show me again. */
function Standing({ board, onChange }: { board: FacultyLeaderboardDto; onChange: () => void }) {
  const { api } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const message = standingMessage(board);
  if (board.faculty === null) return null;

  async function setOptOut(optOut: boolean) {
    setError(null);
    try {
      await api.put('/me/leaderboard-opt-out', { optOut });
      onChange();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  }

  return (
    <div className="standing">
      {message && <p className={board.hidden ? 'alert' : 'alert alert-info'}>{message}</p>}
      <button type="button" className="secondary" onClick={() => setOptOut(!board.hidden)}>
        {board.hidden ? 'Show me on the leaderboard' : 'Hide me from the leaderboard'}
      </button>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

function FacultyPicker({ current }: { current: string }) {
  const [value, setValue] = useState(current);
  function submit(event: FormEvent) {
    event.preventDefault();
    window.location.hash = `/leaderboard?faculty=${encodeURIComponent(value.trim())}`;
  }
  return (
    <form className="inline-form panel" onSubmit={submit}>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Faculty, e.g. Engineering"
        aria-label="Faculty"
        required
      />
      <button type="submit">Show leaderboard</button>
    </form>
  );
}
