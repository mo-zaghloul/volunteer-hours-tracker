import { formatDate, formatHours } from '../lib/format';
import type { HistoryEntryDto } from '../lib/profile';

/** Verified hours history, newest first as the server sends it (VHT-20). */
export function HistoryTable({ history }: { history: HistoryEntryDto[] }) {
  if (history.length === 0) {
    return (
      <p className="empty-state">
        No verified hours yet. They appear here once an organisation confirms them.
      </p>
    );
  }
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Activity</th>
            <th>Organisation</th>
            <th>Date</th>
            <th className="num">Hours</th>
          </tr>
        </thead>
        <tbody>
          {history.map((entry, index) => (
            <tr key={`${entry.date}-${index}`}>
              <td>{entry.opportunityTitle}</td>
              <td>{entry.organisationName}</td>
              <td>{formatDate(entry.date)}</td>
              <td className="num">{formatHours(entry.hours)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The verified total as an ink stamp: the one bold element of the app. */
export function Stamp({ hours }: { hours: number }) {
  return (
    <div className={hours > 0 ? 'stamp' : 'stamp empty'} aria-label={`${hours} verified hours`}>
      <strong>{hours}</strong>
      <span>verified {hours === 1 ? 'hour' : 'hours'}</span>
    </div>
  );
}
