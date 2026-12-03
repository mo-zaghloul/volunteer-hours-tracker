import { describe, expect, it } from 'vitest';
import { ForbiddenError, NotFoundError, ValidationError } from '../../src/backend/errors';
import { HoursService } from '../../src/backend/services/hoursService';
import { addApplication, addEntry, NOW, YESTERDAY } from '../helpers/hoursTestApp';
import { InMemoryHoursRepository } from '../helpers/inMemoryHoursRepository';

const setup = () => {
  const repository = new InMemoryHoursRepository();
  return { repository, service: new HoursService(repository) };
};
const NGO_ID = 5;
const opportunity = { opportunityId: 10, ngoId: NGO_ID, date: YESTERDAY };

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

    const volunteers = await service.listVolunteers(NGO_ID, 10);

    expect(volunteers.map((v) => v.studentName)).toEqual(['Sara Ali']);
  });

  it('shows the confirmed hours next to the name and ignores pending ones', async () => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, ...opportunity });
    addEntry(repository, 100, 4);
    addEntry(repository, 100, 3, false);

    const [sara] = await service.listVolunteers(NGO_ID, 10);

    expect(sara.confirmedHours).toBe(4);
  });

  it('shows 0 confirmed hours for a volunteer without records', async () => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, ...opportunity });

    expect((await service.listVolunteers(NGO_ID, 10))[0].confirmedHours).toBe(0);
  });

  it('throws NotFoundError for an unknown opportunity', async () => {
    await expect(setup().service.listVolunteers(NGO_ID, 999)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('VHT-17: see remaining daily allowance', () => {
  const remainingFor = async (...amounts: number[]) => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, ...opportunity });
    amounts.forEach((amount) => addEntry(repository, 100, amount));
    return (await service.listVolunteers(NGO_ID, 10))[0];
  };

  it('6 confirmed hours show 2 hours remaining', async () => {
    expect(await remainingFor(6)).toMatchObject({ confirmedHours: 6, remainingHours: 2 });
  });

  it('8 confirmed hours show 0 remaining', async () => {
    expect(await remainingFor(8)).toMatchObject({ confirmedHours: 8, remainingHours: 0 });
  });

  it('several entries add up: 3 + 2.5 leave 2.5', async () => {
    expect(await remainingFor(3, 2.5)).toMatchObject({ confirmedHours: 5.5, remainingHours: 2.5 });
  });

  it('pending hours do not reduce the allowance', async () => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, ...opportunity });
    addEntry(repository, 100, 5, false);
    expect((await service.listVolunteers(NGO_ID, 10))[0].remainingHours).toBe(8);
  });
});

describe("VHT-14a: NGO confirms a volunteer's hours", () => {
  it('saves a confirmed entry (confirmedAt = now) for the accepted student', async () => {
    const { repository } = setup();
    const service = new HoursService(repository, () => NOW);
    addApplication(repository, { id: 100, ...opportunity });

    const record = await service.confirmHours(NGO_ID, 100, { date: '2026-12-05', hours: 4 });

    expect(record).toMatchObject({ applicationId: 100, date: '2026-12-05', hours: 4 });
    expect(record.confirmedAt).toBe(NOW.toISOString());
    expect(repository.entries).toHaveLength(1);
  });

  it('throws NotFoundError for an unknown application and saves nothing', async () => {
    const { repository } = setup();
    const service = new HoursService(repository, () => NOW);
    await expect(
      service.confirmHours(NGO_ID, 999, { date: '2026-12-05', hours: 4 }),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(repository.entries).toHaveLength(0);
  });
});

describe('VHT-14b: invalid hours are rejected', () => {
  it.each([
    ['zero', 0],
    ['a negative number', -2],
    ['a non-number', 'four'],
    ['missing', undefined],
    ['NaN', Number.NaN],
  ])('hours %s gives a validation error and saves nothing', async (_name, hoursValue) => {
    const { repository } = setup();
    const service = new HoursService(repository, () => NOW);
    addApplication(repository, { id: 100, ...opportunity });

    await expect(
      service.confirmHours(NGO_ID, 100, { date: '2026-12-05', hours: hoursValue }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(repository.entries).toHaveLength(0);
  });

  it('1.5 hours is accepted', async () => {
    const { repository } = setup();
    const service = new HoursService(repository, () => NOW);
    addApplication(repository, { id: 100, ...opportunity });
    expect(
      (await service.confirmHours(NGO_ID, 100, { date: '2026-12-05', hours: 1.5 })).hours,
    ).toBe(1.5);
  });

  it('a malformed date is a validation error', async () => {
    const { repository } = setup();
    const service = new HoursService(repository, () => NOW);
    addApplication(repository, { id: 100, ...opportunity });
    await expect(
      service.confirmHours(NGO_ID, 100, { date: '05/12/2026', hours: 4 }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('VHT-18: only the owning NGO', () => {
  const OTHER_NGO = 6;

  it('another NGO cannot confirm hours and nothing is saved', async () => {
    const { repository } = setup();
    const service = new HoursService(repository, () => NOW);
    addApplication(repository, { id: 100, ...opportunity });

    await expect(
      service.confirmHours(OTHER_NGO, 100, { date: '2026-12-05', hours: 4 }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(repository.entries).toHaveLength(0);
  });

  it('another NGO gets Forbidden even for an invalid body (ownership comes first)', async () => {
    const { repository } = setup();
    const service = new HoursService(repository, () => NOW);
    addApplication(repository, { id: 100, ...opportunity });

    await expect(service.confirmHours(OTHER_NGO, 100, { hours: -1 })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('another NGO cannot list the volunteers', async () => {
    const { repository, service } = setup();
    addApplication(repository, { id: 100, ...opportunity });
    await expect(service.listVolunteers(OTHER_NGO, 10)).rejects.toBeInstanceOf(ForbiddenError);
  });
});
