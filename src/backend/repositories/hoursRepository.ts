import type { PrismaClient } from '@prisma/client';

export interface OpportunityInfo {
  id: number;
  ngoId: number;
  date: Date;
}

export interface VolunteerApplication {
  id: number;
  studentId: number;
  studentName: string;
  /** APPLIED | ACCEPTED | REJECTED */
  status: string;
  opportunity: OpportunityInfo;
}

export interface HoursEntry {
  id: number;
  applicationId: number;
  date: Date;
  hours: number;
  /** null = pending, set = confirmed by the NGO. */
  confirmedAt: Date | null;
}

export type NewConfirmedEntry = Omit<HoursEntry, 'id' | 'confirmedAt'> & { confirmedAt: Date };

/** The only thing the hours service knows about storage. Tests use an in-memory version. */
export interface HoursRepository {
  findOpportunity(opportunityId: number): Promise<OpportunityInfo | null>;
  findAcceptedApplications(opportunityId: number): Promise<VolunteerApplication[]>;
  findApplication(applicationId: number): Promise<VolunteerApplication | null>;
  /** Every entry of one application, pending and confirmed. */
  findEntries(applicationId: number): Promise<HoursEntry[]>;
  createConfirmedEntry(data: NewConfirmedEntry): Promise<HoursEntry>;
}

const applicationInclude = {
  student: { select: { name: true } },
  opportunity: { select: { id: true, ngoId: true, date: true } },
} as const;

interface ApplicationRow {
  id: number;
  studentId: number;
  status: string;
  student: { name: string };
  opportunity: OpportunityInfo;
}

function toApplication(row: ApplicationRow): VolunteerApplication {
  return {
    id: row.id,
    studentId: row.studentId,
    studentName: row.student.name,
    status: row.status,
    opportunity: row.opportunity,
  };
}

export class PrismaHoursRepository implements HoursRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findOpportunity(opportunityId: number): Promise<OpportunityInfo | null> {
    return this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      select: { id: true, ngoId: true, date: true },
    });
  }

  async findAcceptedApplications(opportunityId: number): Promise<VolunteerApplication[]> {
    const rows = await this.prisma.application.findMany({
      where: { opportunityId, status: 'ACCEPTED' },
      include: applicationInclude,
      orderBy: { id: 'asc' },
    });
    return rows.map(toApplication);
  }

  async findApplication(applicationId: number): Promise<VolunteerApplication | null> {
    const row = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: applicationInclude,
    });
    return row ? toApplication(row) : null;
  }

  findEntries(applicationId: number): Promise<HoursEntry[]> {
    return this.prisma.hoursRecord.findMany({ where: { applicationId }, orderBy: { id: 'asc' } });
  }

  createConfirmedEntry(data: NewConfirmedEntry): Promise<HoursEntry> {
    return this.prisma.hoursRecord.create({ data });
  }
}

/**
 * The production default: the Prisma client is only created when the first hours request arrives,
 * so tests of other features (auth, health) never need a database client.
 */
export function lazyHoursRepository(createPrisma: () => PrismaClient): HoursRepository {
  let repository: PrismaHoursRepository | undefined;
  const real = () => (repository ??= new PrismaHoursRepository(createPrisma()));
  return {
    findOpportunity: (id) => real().findOpportunity(id),
    findAcceptedApplications: (id) => real().findAcceptedApplications(id),
    findApplication: (id) => real().findApplication(id),
    findEntries: (id) => real().findEntries(id),
    createConfirmedEntry: (data) => real().createConfirmedEntry(data),
  };
}
