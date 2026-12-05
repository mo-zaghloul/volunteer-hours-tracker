import type { VolunteerDto } from '@vht/shared';
import { NotFoundError } from '../errors';
import type { HoursRepository } from '../repositories/hoursRepository';
import { confirmedTotal, remainingAllowance } from './hoursRules';

export class HoursService {
  constructor(private readonly repository: HoursRepository) {}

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
}
