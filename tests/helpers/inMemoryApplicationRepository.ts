import { ConflictError } from '../../src/backend/errors';
import type {
  ApplicableOpportunity,
  ApplicationRecord,
  ApplicationRepository,
  UpcomingOpportunity,
} from '../../src/backend/repositories/applicationRepository';

export interface SeedOpportunity extends ApplicableOpportunity {
  title?: string;
  description?: string;
  cancelled?: boolean;
  ngoName?: string;
  date?: Date;
}

export interface SeedApplication {
  studentId: number;
  opportunityId: number;
  studentName?: string;
  status?: string;
}

interface StoredOpportunity extends ApplicableOpportunity {
  title: string;
  description: string;
  cancelled?: boolean;
  ngoName: string;
  date: Date;
}

export class InMemoryApplicationRepository implements ApplicationRepository {
  readonly opportunities: StoredOpportunity[] = [];
  readonly applications: ApplicationRecord[] = [];
  private nextId = 1;

  seedOpportunity(data: SeedOpportunity): void {
    this.opportunities.push({
      title: `Opportunity ${data.id}`,
      description: 'Help out',
      ngoName: `NGO ${data.ngoId}`,
      date: new Date('2026-12-05T06:00:00Z'),
      ...data,
    });
  }

  seedApplication(data: SeedApplication): ApplicationRecord {
    const opportunity = this.opportunities.find((o) => o.id === data.opportunityId);
    if (!opportunity) throw new Error(`Seed opportunity ${data.opportunityId} first`);
    const record: ApplicationRecord = {
      id: this.nextId++,
      studentId: data.studentId,
      studentName: data.studentName ?? `Student ${data.studentId}`,
      opportunityId: opportunity.id,
      opportunityTitle: opportunity.title,
      opportunityDate: opportunity.date,
      ngoId: opportunity.ngoId,
      ngoName: opportunity.ngoName,
      places: opportunity.places,
      status: data.status ?? 'APPLIED',
    };
    this.applications.push(record);
    return record;
  }

  async findOpportunity(opportunityId: number): Promise<ApplicableOpportunity | null> {
    const o = this.opportunities.find((item) => item.id === opportunityId);
    return o ? { id: o.id, ngoId: o.ngoId, places: o.places } : null;
  }

  async countAccepted(opportunityId: number): Promise<number> {
    return this.applications.filter(
      (a) => a.opportunityId === opportunityId && a.status === 'ACCEPTED',
    ).length;
  }

  async hasApplied(studentId: number, opportunityId: number): Promise<boolean> {
    return this.applications.some(
      (a) => a.studentId === studentId && a.opportunityId === opportunityId,
    );
  }

  async create(studentId: number, opportunityId: number): Promise<ApplicationRecord> {
    if (await this.hasApplied(studentId, opportunityId)) {
      throw new ConflictError('You already applied');
    }
    return this.seedApplication({ studentId, opportunityId });
  }

  async findApplication(applicationId: number): Promise<ApplicationRecord | null> {
    return this.applications.find((a) => a.id === applicationId) ?? null;
  }

  async updateStatus(
    applicationId: number,
    status: 'ACCEPTED' | 'REJECTED',
  ): Promise<ApplicationRecord> {
    const record = this.applications.find((a) => a.id === applicationId);
    if (!record) throw new Error(`Unknown application ${applicationId}`);
    record.status = status;
    return record;
  }

  async findByOpportunity(opportunityId: number, status?: string): Promise<ApplicationRecord[]> {
    return this.applications.filter(
      (a) => a.opportunityId === opportunityId && (!status || a.status === status),
    );
  }

  async findByStudent(studentId: number): Promise<ApplicationRecord[]> {
    return this.applications.filter((a) => a.studentId === studentId).reverse();
  }

  async findUpcomingOpportunities(from: Date): Promise<UpcomingOpportunity[]> {
    return this.opportunities
      .filter((o) => !o.cancelled && o.date.getTime() >= from.getTime())
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((o) => ({
        id: o.id,
        ngoId: o.ngoId,
        places: o.places,
        title: o.title,
        description: o.description,
        ngoName: o.ngoName,
        date: o.date,
      }));
  }
}
