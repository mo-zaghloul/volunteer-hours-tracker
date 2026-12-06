import type { PrismaClient } from '@prisma/client';

export interface CertificateStudent {
  id: number;
  name: string;
  email: string;
  universityId: string | null;
  faculty: string | null;
}

/** One hours entry of the student, with the activity it belongs to. */
export interface StudentHoursEntry {
  opportunityId: number;
  title: string;
  organisation: string;
  /** The activity date. */
  date: Date;
  hours: number;
  /** null = pending, set = confirmed by the NGO. */
  confirmedAt: Date | null;
}

export interface CertificateRepository {
  findStudent(studentId: number): Promise<CertificateStudent | null>;
  /** Every entry of the student, pending and confirmed: the service applies the rule. */
  findHoursEntries(studentId: number): Promise<StudentHoursEntry[]>;
}

export class PrismaCertificateRepository implements CertificateRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findStudent(studentId: number): Promise<CertificateStudent | null> {
    return this.prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, name: true, email: true, universityId: true, faculty: true },
    });
  }

  async findHoursEntries(studentId: number): Promise<StudentHoursEntry[]> {
    const rows = await this.prisma.hoursRecord.findMany({
      where: { application: { studentId } },
      include: {
        application: {
          select: {
            opportunity: {
              select: { id: true, title: true, date: true, ngo: { select: { name: true } } },
            },
          },
        },
      },
      orderBy: { id: 'asc' },
    });
    return rows.map(({ hours, confirmedAt, application: { opportunity } }) => ({
      opportunityId: opportunity.id,
      title: opportunity.title,
      organisation: opportunity.ngo.name,
      date: opportunity.date,
      hours,
      confirmedAt,
    }));
  }
}
