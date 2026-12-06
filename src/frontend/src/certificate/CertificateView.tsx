import { splitIntoPages } from '@vht/shared';
import type { CertificateDto } from '@vht/shared';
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
              <header>
                <h1>Certificate of Volunteering</h1>
                <p>
                  {certificate.studentName}
                  {certificate.universityId && ` · ID ${certificate.universityId}`}
                  {certificate.faculty && ` · ${certificate.faculty}`}
                </p>
                <p className="certificate-total">
                  Verified hours: <strong>{certificate.totalHours}</strong>
                </p>
              </header>
            )}
            <table>
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Organisation</th>
                  <th>Date</th>
                  <th>Hours</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.opportunityId}>
                    <td>{a.title}</td>
                    <td>{a.organisation}</td>
                    <td>{a.date}</td>
                    <td>{a.hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {index === pages.length - 1 && <footer>Issued on {certificate.issuedOn}</footer>}
          </div>
        ))}
      </section>
    </>
  );
}
