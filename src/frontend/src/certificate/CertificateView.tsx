import { splitIntoPages } from '@vht/shared';
import type { CertificateDto } from '@vht/shared';
import { formatDate } from '../lib/format';
import { Stamp } from '../ui/HistoryTable';
import './certificate.css';

/**
 * CERT-1 / CERT-2: the student's certificate. Print uses the browser (Save as PDF works the same way);
 * certificate.css hides everything except `.certificate` and starts each page on a new sheet.
 */
export function CertificateView({ certificate }: { certificate: CertificateDto }) {
  if (certificate.activities.length === 0) {
    return <p>No verified hours yet</p>;
  }
  const pages = splitIntoPages(certificate.activities);

  return (
    <>
      <button type="button" className="no-print" onClick={() => window.print()}>
        Print or save as PDF
      </button>
      <section className="certificate">
        {pages.map((rows, index) => (
          <div className="certificate-page" key={index}>
            {index === 0 && (
              <header className="certificate-head">
                <div>
                  <p className="certificate-kicker">Certificate of volunteering</p>
                  <h1>{certificate.studentName}</h1>
                  <p>
                    {[
                      certificate.universityId && `University ID ${certificate.universityId}`,
                      certificate.faculty && `Faculty of ${certificate.faculty}`,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
                <Stamp hours={certificate.totalHours} />
              </header>
            )}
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
                {rows.map((a) => (
                  <tr key={a.opportunityId}>
                    <td>{a.title}</td>
                    <td>{a.organisation}</td>
                    <td>{formatDate(a.date)}</td>
                    <td className="num">{a.hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {index === pages.length - 1 && (
              <footer>
                Issued {formatDate(certificate.issuedOn)}. Only hours confirmed by the organisation
                are listed.
              </footer>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
