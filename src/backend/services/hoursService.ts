import { z } from 'zod';
import type { HoursRecordDto, VolunteerDto } from '@vht/shared';
import { ForbiddenError, NotFoundError, RuleViolationError, ValidationError } from '../errors';
import type { HoursRepository } from '../repositories/hoursRepository';
import { checkConfirmation, confirmedTotal, remainingAllowance, toDay } from './hoursRules';

const confirmHoursSchema = z.object({
  /** The day the hours were worked. */
  date: z
    .string({ message: 'Date is required' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in the format YYYY-MM-DD'),
  // 1.5 is valid; 0, negative numbers and non-numbers are not (VHT-14b).
  hours: z.number({ message: 'Hours must be a number' }).positive('Hours must be greater than 0'),
});

export type ConfirmHoursInput = z.infer<typeof confirmHoursSchema>;

function parseConfirmHours(body: unknown): ConfirmHoursInput {
  const result = confirmHoursSchema.safeParse(body);
  if (!result.success) {
    throw new ValidationError(
      result.error.issues.map((issue) => ({
        field: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

/** VHT-18: only the NGO that runs the activity may see its volunteers or confirm hours. */
function assertOwner(ngoId: number, ownerId: number): void {
  if (ngoId !== ownerId) {
    throw new ForbiddenError('You can only manage the opportunities of your own NGO');
  }
}

export class HoursService {
  /** `now` is the injected clock: tests pass a fixed time. */
  constructor(
    private readonly repository: HoursRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** VHT-13: the accepted volunteers of an opportunity, with the hours already confirmed. */
  async listVolunteers(ngoId: number, opportunityId: number): Promise<VolunteerDto[]> {
    const opportunity = await this.repository.findOpportunity(opportunityId);
    if (!opportunity) throw new NotFoundError('Opportunity not found');
    assertOwner(ngoId, opportunity.ngoId);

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
  async confirmHours(ngoId: number, applicationId: number, body: unknown): Promise<HoursRecordDto> {
    const application = await this.repository.findApplication(applicationId);
    if (!application) throw new NotFoundError('Application not found');
    // VHT-18: ownership comes before validation and every rule, so another NGO learns nothing.
    assertOwner(ngoId, application.opportunity.ngoId);
    const input = parseConfirmHours(body);

    // Entries of the same day add up; pending entries do not count.
    const entries = await this.repository.findEntries(application.id);
    const sameDay = entries.filter((entry) => toDay(entry.date) === input.date);
    const violation = checkConfirmation({
      applicationStatus: application.status,
      opportunityDay: toDay(application.opportunity.date),
      entryDay: input.date,
      today: toDay(this.now()),
      hours: input.hours,
      alreadyConfirmedHours: confirmedTotal(sameDay),
    });
    if (violation) throw new RuleViolationError(violation.code, violation.message);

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
