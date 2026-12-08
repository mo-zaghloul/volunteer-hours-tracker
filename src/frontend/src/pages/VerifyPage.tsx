import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { IssuedCertificateDto } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { normalizeCode } from '../lib/certificates';
import { formatDate } from '../lib/format';
import { Stamp } from '../ui/HistoryTable';

/** Public page, no account needed. Opens with ?code=... from a shared link (VHT-15). */
export function VerifyPage({ initialCode }: { initialCode: string }) {
  const { api } = useAuth();
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<IssuedCertificateDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function check(value: string) {
    setError(null);
    setResult(null);
    try {
      setResult(
        await api.get<IssuedCertificateDto>(
          `/certificates/${encodeURIComponent(normalizeCode(value))}`,
        ),
      );
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 404
          ? `${e.message}. Check the code and try again.`
          : e instanceof Error
            ? e.message
            : 'Something went wrong',
      );
    }
  }

  useEffect(() => {
    // Only the code from the link is checked on open; later checks come from the form.
    if (initialCode) void check(initialCode);
  }, [initialCode]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void check(code);
  }

  return (
    <section className="narrow">
      <h1>Check a certificate</h1>
      <p className="muted">Enter the code printed on a Volunteer Hours certificate.</p>
      <form className="inline-form panel" onSubmit={submit}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="VHT-XXXX-XXXX"
          aria-label="Certificate code"
          required
        />
        <button type="submit">Check code</button>
      </form>
      {error && <p className="alert alert-error">{error}</p>}
      {result && (
        <div className="panel verified">
          <Stamp hours={result.totalHours} />
          <div>
            <h2 style={{ marginTop: 0 }}>{result.studentName}</h2>
            <p>
              Verified on {formatDate(result.issuedOn)}, certificate{' '}
              <span className="code">{result.code}</span>
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
