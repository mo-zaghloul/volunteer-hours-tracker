import { describe, it, expect } from 'vitest';
import { createProfileService } from '../../src/backend/services/profileService';
import { createInMemoryProfileRepository } from '../../src/backend/repositories/profileRepository';
import type { HourRow } from '../../src/backend/repositories/profileRepository';

const row = (overrides: Partial<HourRow> = {}): HourRow => ({
  hours: 3,
  confirmedAt: new Date('2026-12-01'),
  date: new Date('2026-12-01'),
  opportunityTitle: 'Beach clean-up',
  organisationName: 'Green NGO',
  ...overrides,
});

describe('VHT-19: student sees verified total hours', () => {
  it('sums only confirmed hours', async () => {
    const repo = createInMemoryProfileRepository(
      [{ id: 1, name: 'Aser', email: 'aser@test.com', role: 'STUDENT' }],
      { 1: [row({ hours: 4 }), row({ hours: 3 })] },
    );
    const service = createProfileService(repo);
    const result = await service.getMyProfile(1);
    expect(result.verifiedTotalHours).toBe(7);
  });

  it('excludes unconfirmed (pending) records', async () => {
    const repo = createInMemoryProfileRepository(
      [{ id: 1, name: 'Aser', email: 'aser@test.com', role: 'STUDENT' }],
      { 1: [row({ hours: 4, confirmedAt: new Date() }), row({ hours: 10, confirmedAt: null })] },
    );
    const service = createProfileService(repo);
    const result = await service.getMyProfile(1);
    expect(result.verifiedTotalHours).toBe(4);
  });

  it('returns 0 when the student has no hours', async () => {
    const repo = createInMemoryProfileRepository(
      [{ id: 1, name: 'Aser', email: 'aser@test.com', role: 'STUDENT' }],
      {},
    );
    const service = createProfileService(repo);
    const result = await service.getMyProfile(1);
    expect(result.verifiedTotalHours).toBe(0);
  });
});

describe('VHT-20: student sees hours history', () => {
  it('lists confirmed entries newest first and excludes pending ones', async () => {
    const repo = createInMemoryProfileRepository(
      [{ id: 1, name: 'Aser', email: 'aser@test.com', role: 'STUDENT' }],
      {
        1: [
          row({ hours: 2, date: new Date('2026-11-01'), confirmedAt: new Date('2026-11-02') }),
          row({ hours: 5, date: new Date('2026-12-01'), confirmedAt: new Date('2026-12-02') }),
          row({ hours: 9, date: new Date('2026-12-05'), confirmedAt: null }),
        ],
      },
    );
    const service = createProfileService(repo);
    const history = await service.getMyHistory(1);
    expect(history).toHaveLength(2);
    expect(history[0].date).toBe('2026-12-01');
    expect(history[1].date).toBe('2026-11-01');
  });
});

describe('VHT-21: coordinator looks up a student', () => {
  it('returns the verified total and history for a valid student email', async () => {
    const repo = createInMemoryProfileRepository(
      [{ id: 2, name: 'Mona', email: 'mona@test.com', role: 'STUDENT' }],
      { 2: [row({ hours: 6 })] },
    );
    const service = createProfileService(repo);
    const result = await service.lookupStudent('mona@test.com');
    expect(result.verifiedTotalHours).toBe(6);
    expect(result.history).toHaveLength(1);
  });

  it('throws NotFoundError for an unknown email', async () => {
    const repo = createInMemoryProfileRepository([], {});
    const service = createProfileService(repo);
    await expect(service.lookupStudent('nobody@test.com')).rejects.toThrow('Not found');
  });

  it('throws NotFoundError if the email belongs to a non-student', async () => {
    const repo = createInMemoryProfileRepository(
      [{ id: 3, name: 'Some NGO', email: 'ngo@test.com', role: 'NGO' }],
      {},
    );
    const service = createProfileService(repo);
    await expect(service.lookupStudent('ngo@test.com')).rejects.toThrow('Not found');
  });
});
