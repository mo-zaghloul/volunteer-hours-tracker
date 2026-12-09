import type { AuthUser } from '@vht/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { ApplicationService } from '../../src/backend/services/applicationService';
import { InMemoryApplicationRepository } from '../helpers/inMemoryApplicationRepository';

const student: AuthUser = { id: 7, role: 'STUDENT' };
const ngo: AuthUser = { id: 10, role: 'NGO' };
const otherNgo: AuthUser = { id: 11, role: 'NGO' };

let repository: InMemoryApplicationRepository;
let service: ApplicationService;

/** Fill an opportunity with accepted volunteers. */
function acceptVolunteers(opportunityId: number, count: number): void {
  for (let i = 0; i < count; i++) {
    repository.seedApplication({ studentId: 1000 + i, opportunityId, status: 'ACCEPTED' });
  }
}

beforeEach(() => {
  repository = new InMemoryApplicationRepository();
  repository.seedOpportunity({ id: 1, ngoId: ngo.id, places: 2, title: 'Beach clean-up' });
  service = new ApplicationService(repository);
});

describe('ApplicationService.apply: VHT-25', () => {
  it('creates an application with status APPLIED', async () => {
    const result = await service.apply(student, 1);
    expect(result).toMatchObject({
      studentId: 7,
      opportunityId: 1,
      opportunityTitle: 'Beach clean-up',
      status: 'APPLIED',
    });
    expect(result.opportunityDate).toBe('2026-12-05T06:00:00.000Z');
  });

  it('refuses a second application with "You already applied"', async () => {
    await service.apply(student, 1);
    await expect(service.apply(student, 1)).rejects.toThrow('You already applied');
  });

  it('refuses with "No places left" when the opportunity is full', async () => {
    acceptVolunteers(1, 2);
    await expect(service.apply(student, 1)).rejects.toThrow('No places left');
  });

  it('pending applications do not use up places', async () => {
    repository.seedApplication({ studentId: 50, opportunityId: 1 });
    repository.seedApplication({ studentId: 51, opportunityId: 1 });
    await expect(service.apply(student, 1)).resolves.toMatchObject({ status: 'APPLIED' });
  });

  it('throws NotFoundError for an unknown opportunity', async () => {
    await expect(service.apply(student, 99)).rejects.toThrow('Opportunity not found');
  });
});

describe('ApplicationService.decide: VHT-27 (accept)', () => {
  it('accepts a pending application', async () => {
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    const result = await service.decide(ngo, pending.id, 'ACCEPTED');
    expect(result.status).toBe('ACCEPTED');
  });

  it('refuses with "No places left" when all places are taken by accepted students', async () => {
    acceptVolunteers(1, 2);
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    await expect(service.decide(ngo, pending.id, 'ACCEPTED')).rejects.toThrow('No places left');
  });

  it('leaves the status APPLIED when accepting fails', async () => {
    acceptVolunteers(1, 2);
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    await service.decide(ngo, pending.id, 'ACCEPTED').catch(() => undefined);
    expect((await repository.findApplication(pending.id))?.status).toBe('APPLIED');
  });

  it('refuses an application that was already decided', async () => {
    const decided = repository.seedApplication({
      studentId: 7,
      opportunityId: 1,
      status: 'ACCEPTED',
    });
    await expect(service.decide(ngo, decided.id, 'ACCEPTED')).rejects.toThrow(
      'This application was already decided',
    );
  });

  it('only the owning NGO can decide (ForbiddenError, nothing saved)', async () => {
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    await expect(service.decide(otherNgo, pending.id, 'ACCEPTED')).rejects.toThrow(
      'You do not own this opportunity',
    );
    expect((await repository.findApplication(pending.id))?.status).toBe('APPLIED');
  });

  it('throws NotFoundError for an unknown application', async () => {
    await expect(service.decide(ngo, 99, 'ACCEPTED')).rejects.toThrow('Application not found');
  });
});

describe('ApplicationService.listApplicants', () => {
  it("lists the applicants of the NGO's own opportunity, optionally by status", async () => {
    repository.seedApplication({ studentId: 7, opportunityId: 1 });
    repository.seedApplication({ studentId: 8, opportunityId: 1, status: 'ACCEPTED' });
    expect(await service.listApplicants(ngo, 1)).toHaveLength(2);
    const accepted = await service.listApplicants(ngo, 1, 'ACCEPTED');
    expect(accepted.map((a) => a.studentId)).toEqual([8]);
  });

  it('refuses another NGO and unknown opportunities', async () => {
    await expect(service.listApplicants(otherNgo, 1)).rejects.toThrow(
      'You do not own this opportunity',
    );
    await expect(service.listApplicants(ngo, 99)).rejects.toThrow('Opportunity not found');
  });
});

describe('ApplicationService.decide: VHT-28 (reject)', () => {
  it('rejects a pending application', async () => {
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    const result = await service.decide(ngo, pending.id, 'REJECTED');
    expect(result.status).toBe('REJECTED');
  });

  it('can reject even when the opportunity is full', async () => {
    acceptVolunteers(1, 2);
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    const result = await service.decide(ngo, pending.id, 'REJECTED');
    expect(result.status).toBe('REJECTED');
  });

  it('a rejected application cannot be accepted afterwards', async () => {
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    await service.decide(ngo, pending.id, 'REJECTED');
    await expect(service.decide(ngo, pending.id, 'ACCEPTED')).rejects.toThrow(
      'This application was already decided',
    );
  });

  it('only the owning NGO can reject (nothing saved)', async () => {
    const pending = repository.seedApplication({ studentId: 7, opportunityId: 1 });
    await expect(service.decide(otherNgo, pending.id, 'REJECTED')).rejects.toThrow(
      'You do not own this opportunity',
    );
    expect((await repository.findApplication(pending.id))?.status).toBe('APPLIED');
  });
});

describe('ApplicationService.listMine: VHT-29', () => {
  it('shows only my applications, each with opportunity and status', async () => {
    repository.seedApplication({ studentId: 7, opportunityId: 1 });
    repository.seedApplication({ studentId: 8, opportunityId: 1 });
    const mine = await service.listMine(student);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ opportunityTitle: 'Beach clean-up', status: 'APPLIED' });
  });

  it('returns an empty list when I have none (the page shows the empty state)', async () => {
    expect(await service.listMine(student)).toEqual([]);
  });
});
