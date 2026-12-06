import type { CertificateActivityDto, CertificateDto } from '@vht/shared';
import { NotFoundError } from '../errors';
import type {
  CertificateRepository,
  StudentHoursEntry,
} from '../repositories/certificateRepository';
import { toCairoDay } from './dates';
import { confirmedTotal } from './hoursRules';

export class CertificateService {
  constructor(
    private readonly repository: CertificateRepository,
    /** Injected clock (repo guide), so tests can fix the issue date. */
    private readonly now: () => Date = () => new Date(),
  ) {}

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
