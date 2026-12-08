import type { PublicUser } from '@vht/shared';

/** GET /api/me/history and the history inside a lookup (VHT-20): confirmed hours only. */
export interface HistoryEntryDto {
  opportunityTitle: string;
  organisationName: string;
  date: string; // YYYY-MM-DD
  hours: number;
}

/** GET /api/me/profile (VHT-19). */
export interface ProfileDto {
  user: PublicUser;
  verifiedTotalHours: number;
}

/** GET /api/students/lookup (VHT-21). */
export interface StudentLookupDto extends ProfileDto {
  history: HistoryEntryDto[];
}

/** Emails are stored trimmed and lower case at registration, so search the same way. */
export function lookupPath(email: string): string {
  return `/students/lookup?email=${encodeURIComponent(email.trim().toLowerCase())}`;
}
