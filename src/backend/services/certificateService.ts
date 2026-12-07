import { randomInt } from 'node:crypto';
import type { CertificateActivityDto, CertificateDto, IssuedCertificateDto } from '@vht/shared';
import { ConflictError, NotFoundError } from '../errors';
import type {
  CertificateRepository,
  CertificateSnapshot,
  StudentHoursEntry,
} from '../repositories/certificateRepository';
import { toCairoDay } from './dates';
import { confirmedTotal } from './hoursRules';

// No 0/O or 1/I, so a code read from paper is not mistyped.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** CERT-3: a hard-to-guess code like VHT-7KQ2-MX9P (32^8, about 10^12 possibilities). */
export function randomCertificateCode(): string {
  const part = () => Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(32)]).join('');
  return `VHT-${part()}-${part()}`;
}

const toIssuedDto = (s: CertificateSnapshot): IssuedCertificateDto => ({
  code: s.code,
  studentName: s.studentName,
  totalHours: s.totalHours,
  issuedOn: toCairoDay(s.issuedAt),
});

export class CertificateService {
  constructor(
    private readonly repository: CertificateRepository,
    /** Injected clock (repo guide), so tests can fix the issue date. */
    private readonly now: () => Date = () => new Date(),
    private readonly newCode: () => string = randomCertificateCode,
  ) {}

  /** CERT-3: stores a snapshot with a unique code, so the hours can be checked later as issued. */
  async issueCertificate(studentId: number): Promise<IssuedCertificateDto> {
    const { studentName, totalHours } = await this.getMyCertificate(studentId);
    if (totalHours === 0) throw new ConflictError('No verified hours yet');
    const saved = await this.repository.saveCertificate({
      code: this.newCode(),
      studentId,
      studentName,
      totalHours,
      issuedAt: this.now(),
    });
    return toIssuedDto(saved);
  }

  /** CERT-3: public check of a code. Case and spaces around it do not matter. */
  async verifyCertificate(code: string): Promise<IssuedCertificateDto> {
    const snapshot = await this.repository.findCertificateByCode(code.trim().toUpperCase());
    if (!snapshot) throw new NotFoundError('Certificate not found');
    return toIssuedDto(snapshot);
  }

  /** CERT-1: the student's verified hours. Uses `confirmedTotal`, the same rule as the profile. */
  async getMyCertificate(studentId: number): Promise<CertificateDto> {
    const student = await this.repository.findStudent(studentId);
    if (!student) throw new NotFoundError('Student not found');
    const entries = await this.repository.findHoursEntries(studentId);

    const byActivity = new Map<number, StudentHoursEntry[]>();
    for (const entry of entries) {
      byActivity.set(entry.opportunityId, [...(byActivity.get(entry.opportunityId) ?? []), entry]);
    }
    const activities: CertificateActivityDto[] = [...byActivity.values()]
      .map((group) => ({
        opportunityId: group[0].opportunityId,
        title: group[0].title,
        organisation: group[0].organisation,
        date: toCairoDay(group[0].date),
        hours: confirmedTotal(group),
      }))
      .filter((activity) => activity.hours > 0) // an activity with only pending hours is not listed
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      studentName: student.name,
      email: student.email,
      universityId: student.universityId,
      faculty: student.faculty,
      totalHours: confirmedTotal(entries),
      activities,
      issuedOn: toCairoDay(this.now()),
    };
  }
}
