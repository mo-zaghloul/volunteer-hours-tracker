import type { PrismaClient } from '@prisma/client';

export interface OpportunityRecord {
  id: number;
  ngoId: number;
  title: string;
  description: string;
  date: Date;
  places: number;
}

export type NewOpportunityRecord = Omit<OpportunityRecord, 'id'>;

/** The only thing services know about storage. Tests use an in-memory version. */
export interface OpportunityRepository {
  create(data: NewOpportunityRecord): Promise<OpportunityRecord>;
  findByNgo(ngoId: number): Promise<OpportunityRecord[]>;
}

export class PrismaOpportunityRepository implements OpportunityRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: NewOpportunityRecord): Promise<OpportunityRecord> {
    return this.prisma.opportunity.create({ data });
  }

  findByNgo(ngoId: number): Promise<OpportunityRecord[]> {
    return this.prisma.opportunity.findMany({ where: { ngoId }, orderBy: { date: 'asc' } });
  }
}
