/** One activity on the certificate: only confirmed hours are listed (CERT-1). */
export interface CertificateActivityDto {
  opportunityId: number;
  title: string;
  organisation: string;
  date: string; // YYYY-MM-DD (Cairo)
  hours: number;
}

/** GET /api/me/certificate. `activities` is empty when the student has no verified hours yet. */
export interface CertificateDto {
  studentName: string;
  email: string;
  universityId: string | null;
  faculty: string | null;
  totalHours: number;
  activities: CertificateActivityDto[];
  /** CERT-2: the day the certificate was printed or downloaded (YYYY-MM-DD, Cairo). */
  issuedOn: string;
}

/** CERT-2: 10 activity rows fit on one A4 page next to the header and the total. */
export const CERTIFICATE_ROWS_PER_PAGE = 10;

/** CERT-2: splits the activity rows into printed pages, so a row is never cut in half. */
export function splitIntoPages<T>(rows: readonly T[], perPage = CERTIFICATE_ROWS_PER_PAGE): T[][] {
  if (rows.length === 0) return [[]];
  const pages: T[][] = [];
  for (let i = 0; i < rows.length; i += perPage) pages.push(rows.slice(i, i + perPage));
  return pages;
}

/** CERT-3: what an issued certificate stores, and what anyone sees when they check its code. */
export interface IssuedCertificateDto {
  code: string;
  studentName: string;
  /** The verified total on the issue date: later hours do not change it. */
  totalHours: number;
  issuedOn: string; // YYYY-MM-DD (Cairo)
}
