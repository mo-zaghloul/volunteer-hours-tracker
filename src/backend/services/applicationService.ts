import type { ApplicationDto, ApplicationStatus, AuthUser } from '@vht/shared';
import type { ApplicationDecision } from '@vht/shared';
import { ForbiddenError, NotFoundError } from '../errors';
import type {
  ApplicationRecord,
  ApplicationRepository,
} from '../repositories/applicationRepository';
import { assertCanApply, assertCanDecide } from './applicationRules';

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

  /** VHT-27 (accept) and VHT-28 (reject): the owning NGO decides a pending application. */
  async decide(
    ngo: AuthUser,
    applicationId: number,
    decision: ApplicationDecision,
  ): Promise<ApplicationDto> {
    const application = await this.repository.findApplication(applicationId);
    if (!application) throw new NotFoundError('Application not found');
    if (application.ngoId !== ngo.id) throw new ForbiddenError('You do not own this opportunity');

    assertCanDecide({
      status: application.status,
      decision,
      acceptedCount:
        decision === 'ACCEPTED'
          ? await this.repository.countAccepted(application.opportunityId)
          : 0,
      places: application.places,
    });

    return toDto(await this.repository.updateStatus(application.id, decision));
  }

  /** VHT-29: the student's own applications, newest first. */
  async listMine(student: AuthUser): Promise<ApplicationDto[]> {
    return (await this.repository.findByStudent(student.id)).map(toDto);
  }
}
