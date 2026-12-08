import type { AuthUser } from '@vht/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { ApplicationService } from '../../src/backend/services/applicationService';
import { InMemoryApplicationRepository } from '../helpers/inMemoryApplicationRepository';

const student: AuthUser = { id: 7, role: 'STUDENT' };
const ngo: AuthUser = { id: 10, role: 'NGO' };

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

describe('ApplicationService.apply: VHT-10', () => {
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
