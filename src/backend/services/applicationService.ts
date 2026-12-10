import type { ApplicationDto, ApplicationStatus, AuthUser, OpenOpportunityDto } from '@vht/shared';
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
  constructor(
    private readonly repository: ApplicationRepository,
    /** Injected clock (repo guide), so tests can fix "now". */
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * The student's list to apply from: upcoming opportunities with places left and
   * the student's own status, so the page shows Apply, Full or the application status.
   */
  async listOpen(student: AuthUser): Promise<OpenOpportunityDto[]> {
    const [opportunities, mine] = await Promise.all([
      this.repository.findUpcomingOpportunities(this.now()),
      this.repository.findByStudent(student.id),
    ]);
    const myStatus = new Map(mine.map((a) => [a.opportunityId, a.status as ApplicationStatus]));
    return Promise.all(
      opportunities.map(async (o) => ({
        id: o.id,
        title: o.title,
        description: o.description,
        ngoName: o.ngoName,
        date: o.date.toISOString(),
        places: o.places,
        placesLeft: Math.max(0, o.places - (await this.repository.countAccepted(o.id))),
        myStatus: myStatus.get(o.id) ?? null,
      })),
    );
  }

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
