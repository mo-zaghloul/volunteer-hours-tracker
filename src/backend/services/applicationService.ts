import type { ApplicationDto, ApplicationStatus, AuthUser } from '@vht/shared';
import type { ApplicationDecision } from '@vht/shared';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors';
import type {
  ApplicationRecord,
  ApplicationRepository,
} from '../repositories/applicationRepository';
import { assertCanAccept, assertCanApply } from './applicationRules';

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

  /** VHT-27, VHT-28: the NGO sees who applied to one of its own opportunities. */
  async listApplicants(
    ngo: AuthUser,
    opportunityId: number,
    status?: ApplicationStatus,
  ): Promise<ApplicationDto[]> {
    const opportunity = await this.repository.findOpportunity(opportunityId);
    if (!opportunity) throw new NotFoundError('Opportunity not found');
    if (opportunity.ngoId !== ngo.id) throw new ForbiddenError('You do not own this opportunity');

    return (await this.repository.findByOpportunity(opportunity.id, status)).map(toDto);
  }

  /** VHT-27: the NGO accepts an applicant. Rejecting arrives with VHT-28. */
  async decide(
    ngo: AuthUser,
    applicationId: number,
    decision: ApplicationDecision,
  ): Promise<ApplicationDto> {
    if (decision !== 'ACCEPTED') {
      throw new ValidationError([{ field: 'decision', message: 'Rejecting is not available yet' }]);
    }
    const application = await this.repository.findApplication(applicationId);
    if (!application) throw new NotFoundError('Application not found');
    if (application.ngoId !== ngo.id) throw new ForbiddenError('You do not own this opportunity');

    assertCanAccept({
      status: application.status,
      acceptedCount: await this.repository.countAccepted(application.opportunityId),
      places: application.places,
    });

    return toDto(await this.repository.updateStatus(application.id, 'ACCEPTED'));
  }
}
