import type { PrismaClient } from '@prisma/client';
import { ConflictError } from '../errors';

/** The slice of an opportunity that applying needs. */
export interface ApplicableOpportunity {
  id: number;
  ngoId: number;
  places: number;
}

/** One application with the opportunity data around it. */
export interface ApplicationRecord {
  id: number;
  studentId: number;
  studentName: string;
  opportunityId: number;
  opportunityTitle: string;
  opportunityDate: Date;
  /** Owner of the opportunity: only this NGO may decide the application. */
  ngoId: number;
  ngoName: string;
  places: number;
  /** APPLIED | ACCEPTED | REJECTED */
  status: string;
}

/** An upcoming opportunity as the student list shows it. */
export interface UpcomingOpportunity extends ApplicableOpportunity {
  title: string;
  description: string;
  ngoName: string;
  date: Date;
}

/** The only thing the application service knows about storage. Tests use an in-memory version. */
export interface ApplicationRepository {
  findOpportunity(opportunityId: number): Promise<ApplicableOpportunity | null>;
  countAccepted(opportunityId: number): Promise<number>;
  hasApplied(studentId: number, opportunityId: number): Promise<boolean>;
  create(studentId: number, opportunityId: number): Promise<ApplicationRecord>;
  findApplication(applicationId: number): Promise<ApplicationRecord | null>;
  updateStatus(applicationId: number, status: 'ACCEPTED' | 'REJECTED'): Promise<ApplicationRecord>;
  findByOpportunity(opportunityId: number, status?: string): Promise<ApplicationRecord[]>;
  findByStudent(studentId: number): Promise<ApplicationRecord[]>;
  /** Not cancelled opportunities on or after `from`, soonest first. */
  findUpcomingOpportunities(from: Date): Promise<UpcomingOpportunity[]>;
}

const include = {
  student: { select: { name: true } },
  opportunity: {
    select: {
      title: true,
      date: true,
      places: true,
      ngoId: true,
      ngo: { select: { name: true } },
    },
  },
} as const;

interface ApplicationRow {
  id: number;
  studentId: number;
  opportunityId: number;
  status: string;
  student: { name: string };
  opportunity: {
    title: string;
    date: Date;
    places: number;
    ngoId: number;
    ngo: { name: string };
  };
}

function toRecord(row: ApplicationRow): ApplicationRecord {
  return {
    id: row.id,
    studentId: row.studentId,
    studentName: row.student.name,
    opportunityId: row.opportunityId,
    opportunityTitle: row.opportunity.title,
    opportunityDate: row.opportunity.date,
    ngoId: row.opportunity.ngoId,
    ngoName: row.opportunity.ngo.name,
    places: row.opportunity.places,
    status: row.status,
  };
}

export class PrismaApplicationRepository implements ApplicationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findOpportunity(opportunityId: number): Promise<ApplicableOpportunity | null> {
    return this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
      select: { id: true, ngoId: true, places: true },
    });
  }

  countAccepted(opportunityId: number): Promise<number> {
    return this.prisma.application.count({ where: { opportunityId, status: 'ACCEPTED' } });
  }

  async hasApplied(studentId: number, opportunityId: number): Promise<boolean> {
    const count = await this.prisma.application.count({ where: { studentId, opportunityId } });
    return count > 0;
  }

  async create(studentId: number, opportunityId: number): Promise<ApplicationRecord> {
    try {
      const row = await this.prisma.application.create({
        data: { studentId, opportunityId },
        include,
      });
      return toRecord(row);
    } catch (error) {
      // @@unique([studentId, opportunityId]): two simultaneous requests cannot both win.
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictError('You already applied');
      }
      throw error;
    }
  }

  async findApplication(applicationId: number): Promise<ApplicationRecord | null> {
    const row = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include,
    });
    return row ? toRecord(row) : null;
  }

  async updateStatus(
    applicationId: number,
    status: 'ACCEPTED' | 'REJECTED',
  ): Promise<ApplicationRecord> {
    const row = await this.prisma.application.update({
      where: { id: applicationId },
      data: { status },
      include,
    });
    return toRecord(row);
  }

  async findByOpportunity(opportunityId: number, status?: string): Promise<ApplicationRecord[]> {
    const rows = await this.prisma.application.findMany({
      where: { opportunityId, ...(status ? { status } : {}) },
      include,
      orderBy: { id: 'asc' },
    });
    return rows.map(toRecord);
  }

  async findByStudent(studentId: number): Promise<ApplicationRecord[]> {
    const rows = await this.prisma.application.findMany({
      where: { studentId },
      include,
      orderBy: { id: 'desc' },
    });
    return rows.map(toRecord);
  }

  async findUpcomingOpportunities(from: Date): Promise<UpcomingOpportunity[]> {
    const rows = await this.prisma.opportunity.findMany({
      where: { date: { gte: from }, cancelledAt: null },
      orderBy: { date: 'asc' },
      select: {
        id: true,
        ngoId: true,
        places: true,
        title: true,
        description: true,
        date: true,
        ngo: { select: { name: true } },
      },
    });
    return rows.map(({ ngo, ...o }) => ({ ...o, ngoName: ngo.name }));
  }
}
