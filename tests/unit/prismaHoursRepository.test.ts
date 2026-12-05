import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import {
  lazyHoursRepository,
  PrismaHoursRepository,
} from '../../src/backend/repositories/hoursRepository';

// No real database in unit tests: a fake Prisma client checks the queries and the mapping.
const fakePrisma = (models: object) => models as unknown as PrismaClient;

const date = new Date('2026-12-05T06:00:00Z');
const row = {
  id: 100,
  studentId: 1,
  status: 'ACCEPTED',
  student: { name: 'Sara Ali' },
  opportunity: { id: 10, ngoId: 5, date },
};

describe('PrismaHoursRepository', () => {
  it('asks only for ACCEPTED applications of the opportunity and maps the student name', async () => {
    const findMany = vi.fn().mockResolvedValue([row]);
    const repo = new PrismaHoursRepository(fakePrisma({ application: { findMany } }));

    const result = await repo.findAcceptedApplications(10);

    expect(findMany.mock.calls[0][0].where).toEqual({ opportunityId: 10, status: 'ACCEPTED' });
    expect(result).toEqual([
      {
        id: 100,
        studentId: 1,
        studentName: 'Sara Ali',
        status: 'ACCEPTED',
        opportunity: row.opportunity,
      },
    ]);
  });

  it('returns null for an application that does not exist', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const repo = new PrismaHoursRepository(fakePrisma({ application: { findUnique } }));
    await expect(repo.findApplication(999)).resolves.toBeNull();
  });

  it('saves a confirmed entry with the data it was given', async () => {
    const create = vi.fn().mockImplementation(({ data }) => Promise.resolve({ id: 1, ...data }));
    const repo = new PrismaHoursRepository(fakePrisma({ hoursRecord: { create } }));
    const data = { applicationId: 100, date, hours: 4, confirmedAt: new Date() };

    await expect(repo.createConfirmedEntry(data)).resolves.toMatchObject(data);
    expect(create).toHaveBeenCalledWith({ data });
  });
});

describe('lazyHoursRepository', () => {
  it('does not create the Prisma client until the first call', async () => {
    const createPrisma = vi.fn(() =>
      fakePrisma({ opportunity: { findUnique: vi.fn().mockResolvedValue(null) } }),
    );
    const repo = lazyHoursRepository(createPrisma);
    expect(createPrisma).not.toHaveBeenCalled();

    await repo.findOpportunity(1);
    await repo.findOpportunity(2);

    expect(createPrisma).toHaveBeenCalledTimes(1);
  });
});
