import type { HoursRecordDto, VolunteerDto } from '@vht/shared';
import { NotFoundError } from '../errors';
import type { HoursRepository } from '../repositories/hoursRepository';
import { confirmedTotal, remainingAllowance, toDay } from './hoursRules';

export interface ConfirmHoursInput {
  /** The day the hours were worked, YYYY-MM-DD. */
  date: string;
  hours: number;
}

export class HoursService {
  /** `now` is the injected clock: tests pass a fixed time. */
  constructor(
    private readonly repository: HoursRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** VHT-13: the accepted volunteers of an opportunity, with the hours already confirmed. */
  async listVolunteers(opportunityId: number): Promise<VolunteerDto[]> {
    const opportunity = await this.repository.findOpportunity(opportunityId);
    if (!opportunity) throw new NotFoundError('Opportunity not found');

    const applications = await this.repository.findAcceptedApplications(opportunity.id);
    return Promise.all(
      applications.map(async (application) => {
        const confirmedHours = confirmedTotal(await this.repository.findEntries(application.id));
        return {
          applicationId: application.id,
          studentId: application.studentId,
          studentName: application.studentName,
          confirmedHours,
          remainingHours: remainingAllowance(confirmedHours),
        };
      }),
    );
  }

  /** VHT-14a: the NGO confirms the hours a volunteer worked; the entry is saved as confirmed. */
  async confirmHours(applicationId: number, input: ConfirmHoursInput): Promise<HoursRecordDto> {
    const application = await this.repository.findApplication(applicationId);
    if (!application) throw new NotFoundError('Application not found');

    const confirmedAt = this.now();
    const entry = await this.repository.createConfirmedEntry({
      applicationId: application.id,
      date: new Date(`${input.date}T00:00:00.000Z`),
      hours: input.hours,
      confirmedAt,
    });
    return {
      id: entry.id,
      applicationId: entry.applicationId,
      date: toDay(entry.date),
      hours: entry.hours,
      confirmedAt: confirmedAt.toISOString(),
    };
  }
}
