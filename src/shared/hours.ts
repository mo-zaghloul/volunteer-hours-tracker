/** One accepted volunteer of an opportunity, as the NGO sees them (VHT-13, VHT-17). */
export interface VolunteerDto {
  applicationId: number;
  studentId: number;
  studentName: string;
  /** Hours the NGO has confirmed for this volunteer. Pending hours are never counted. */
  confirmedHours: number;
  /** What the NGO can still confirm for this volunteer today. 0 means the hours input is disabled. */
  remainingHours: number;
}

/** A confirmed hours entry (VHT-14a). */
export interface HoursRecordDto {
  id: number;
  applicationId: number;
  date: string; // YYYY-MM-DD
  hours: number;
  confirmedAt: string; // ISO 8601
}
