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
}
