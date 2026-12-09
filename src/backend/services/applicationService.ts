import type { ApplicationDto, ApplicationStatus, AuthUser } from '@vht/shared';
import { NotFoundError } from '../errors';
import type {
  ApplicationRecord,
  ApplicationRepository,
} from '../repositories/applicationRepository';
import { assertCanApply } from './applicationRules';

function toDto(record: ApplicationRecord): ApplicationDto {
  return {
    id: record.id,
    studentId: record.studentId,
    studentName: record.studentName,
    opportunityId: record.opportunityId,
    opportunityTitle: record.opportunityTitle,
    ngoName: record.ngoName,
    opportunityDate: record.opportunityDate.toISOString(),
    status: record.status as ApplicationStatus,
  };
}

export class ApplicationService {
  constructor(private readonly repository: ApplicationRepository) {}

  /** VHT-25: a student applies to an opportunity. */
  async apply(student: AuthUser, opportunityId: number): Promise<ApplicationDto> {
    const opportunity = await this.repository.findOpportunity(opportunityId);
    if (!opportunity) throw new NotFoundError('Opportunity not found');

    assertCanApply({
      alreadyApplied: await this.repository.hasApplied(student.id, opportunity.id),
      acceptedCount: await this.repository.countAccepted(opportunity.id),
      places: opportunity.places,
    });

    return toDto(await this.repository.create(student.id, opportunity.id));
  }
}
