import { useState } from 'react';
import type { CertificateDto, IssuedCertificateDto } from '@vht/shared';
import { CertificateView } from '../certificate/CertificateView';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { verificationLink } from '../lib/certificates';
import { formatDate } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import { Status } from '../ui/Field';

/** The student's certificate (VHT-12), print (VHT-14) and verification code (VHT-15). */
export function CertificatePage() {
  const { api } = useAuth();
  const certificate = useLoad(() => api.get<CertificateDto>('/me/certificate'), [api]);
  const [issued, setIssued] = useState<IssuedCertificateDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function issue() {
    setError(null);
    try {
      setIssued(await api.post<IssuedCertificateDto>('/me/certificates'));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  }

  const hasHours = (certificate.data?.activities.length ?? 0) > 0;

  return (
    <section>
      <h1 className="no-print">My certificate</h1>
      <Status loading={certificate.loading} error={certificate.error} />
      {certificate.data && !hasHours && (
        <p className="empty-state">
          No verified hours yet. Your certificate appears once an organisation confirms your hours.
        </p>
      )}
      {hasHours && (
        <div className="panel no-print">
          {issued ? (
            <>
              <p>
                Share this code: <strong className="code">{issued.code}</strong>
              </p>
              <p className="muted small">
                Issued {formatDate(issued.issuedOn)} with {issued.totalHours} hours. Anyone can
                check it at{' '}
                <a href={`#/verify?code=${issued.code}`}>
                  {verificationLink(window.location.origin, issued.code)}
                </a>
              </p>
            </>
          ) : (
            <div className="inline-form">
              <p className="muted" style={{ margin: 0, flex: 1 }}>
                Get a code that employers can check without an account. It keeps today&apos;s hours.
              </p>
              <button type="button" className="secondary" onClick={issue}>
                Get a verification code
              </button>
            </div>
          )}
          {error && <p className="field-error">{error}</p>}
        </div>
      )}
      {hasHours && certificate.data && <CertificateView certificate={certificate.data} />}
    </section>
  );
}
