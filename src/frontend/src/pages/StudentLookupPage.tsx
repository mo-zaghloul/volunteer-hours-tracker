import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { lookupPath } from '../lib/profile';
import type { StudentLookupDto } from '../lib/profile';
import { HistoryTable, Stamp } from '../ui/HistoryTable';

/** A coordinator looks up any student by email, read-only (VHT-21). */
export function StudentLookupPage() {
  const { api } = useAuth();
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<StudentLookupDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function search(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api.get<StudentLookupDto>(lookupPath(email)));
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 404
          ? 'No student is registered with this email. Check the spelling and try again.'
          : e instanceof Error
            ? e.message
            : 'Something went wrong',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Look up a student</h1>
      <form className="inline-form panel" onSubmit={search}>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Student email"
          aria-label="Student email"
          required
        />
        <button type="submit" disabled={busy}>
          Look up
        </button>
      </form>
      {error && <p className="alert alert-error">{error}</p>}
      {result && (
        <>
          <div className="summary">
            <Stamp hours={result.verifiedTotalHours} />
            <div>
              <h2>{result.user.name}</h2>
              <p className="muted">{result.user.email}</p>
            </div>
          </div>
          <h2>History</h2>
          <HistoryTable history={result.history} />
        </>
      )}
    </section>
  );
}
