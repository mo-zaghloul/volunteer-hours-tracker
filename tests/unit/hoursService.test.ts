import { describe, expect, it } from 'vitest';
import { NotFoundError } from '../../src/backend/errors';
import { HoursService } from '../../src/backend/services/hoursService';
import { addApplication, addEntry, YESTERDAY } from '../helpers/hoursTestApp';
import { InMemoryHoursRepository } from '../helpers/inMemoryHoursRepository';

const setup = () => {
  const repository = new InMemoryHoursRepository();
  return { repository, service: new HoursService(repository) };
};
const opportunity = { opportunityId: 10, ngoId: 5, date: YESTERDAY };

describe('VHT-13: NGO sees accepted volunteers', () => {
  it('lists only ACCEPTED students, not applied or rejected ones', async () => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, studentName: 'Sara Ali', ...opportunity });
    addApplication(repository, {
      id: 101,
      studentName: 'Omar Hassan',
      status: 'REJECTED',
      ...opportunity,
    });
    addApplication(repository, {
      id: 102,
      studentName: 'Nour Adel',
      status: 'APPLIED',
      ...opportunity,
    });

    const volunteers = await service.listVolunteers(10);

    expect(volunteers.map((v) => v.studentName)).toEqual(['Sara Ali']);
  });

  it('shows the confirmed hours next to the name and ignores pending ones', async () => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, ...opportunity });
    addEntry(repository, 100, 4);
    addEntry(repository, 100, 3, false);

    const [sara] = await service.listVolunteers(10);

    expect(sara.confirmedHours).toBe(4);
  });

  it('shows 0 confirmed hours for a volunteer without records', async () => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, ...opportunity });

    expect((await service.listVolunteers(10))[0].confirmedHours).toBe(0);
  });

  it('throws NotFoundError for an unknown opportunity', async () => {
    await expect(setup().service.listVolunteers(999)).rejects.toBeInstanceOf(NotFoundError);
  });
});
