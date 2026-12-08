import type {
  NewOpportunityRecord,
  OpportunityRecord,
  OpportunityRepository,
} from '../../src/backend/repositories/opportunityRepository';

export class InMemoryOpportunityRepository implements OpportunityRepository {
  readonly items: OpportunityRecord[] = [];
  private nextId = 1;

  async create(data: NewOpportunityRecord): Promise<OpportunityRecord> {
    const record = { id: this.nextId++, ...data };
    this.items.push(record);
    return record;
  }

  async findByNgo(ngoId: number): Promise<OpportunityRecord[]> {
    return this.items.filter((o) => o.ngoId === ngoId);
  }
}
