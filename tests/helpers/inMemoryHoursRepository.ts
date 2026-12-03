import type {
  HoursEntry,
  HoursRepository,
  NewConfirmedEntry,
  OpportunityInfo,
  VolunteerApplication,
} from '../../src/backend/repositories/hoursRepository';

export class InMemoryHoursRepository implements HoursRepository {
  readonly opportunities: OpportunityInfo[] = [];
  readonly applications: VolunteerApplication[] = [];
  readonly entries: HoursEntry[] = [];
  private nextEntryId = 1;

  async findOpportunity(opportunityId: number): Promise<OpportunityInfo | null> {
    return this.opportunities.find((o) => o.id === opportunityId) ?? null;
  }

  async findAcceptedApplications(opportunityId: number): Promise<VolunteerApplication[]> {
    return this.applications.filter(
      (a) => a.opportunity.id === opportunityId && a.status === 'ACCEPTED',
    );
  }

  async findApplication(applicationId: number): Promise<VolunteerApplication | null> {
    return this.applications.find((a) => a.id === applicationId) ?? null;
  }

  async findEntries(applicationId: number): Promise<HoursEntry[]> {
    return this.entries.filter((e) => e.applicationId === applicationId);
  }

  async createConfirmedEntry(data: NewConfirmedEntry): Promise<HoursEntry> {
    const entry = { id: this.nextEntryId++, ...data };
    this.entries.push(entry);
    return entry;
  }
}
