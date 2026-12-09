export type ApplicationStatus = 'APPLIED' | 'ACCEPTED' | 'REJECTED';

/** What an NGO can decide about a pending application (VHT-27 accept, VHT-28 reject). */
export type ApplicationDecision = 'ACCEPTED' | 'REJECTED';

/** An application as the API returns it (VHT-25, VHT-27, VHT-28, VHT-29). */
export interface ApplicationDto {
  id: number;
  studentId: number;
  studentName: string;
  opportunityId: number;
  opportunityTitle: string;
  ngoName: string;
  opportunityDate: string; // ISO 8601
  status: ApplicationStatus;
}
