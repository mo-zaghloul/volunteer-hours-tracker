import { beforeEach, describe, expect, it } from 'vitest';
import { ValidationError } from '../../src/backend/services/opportunityService';
import { OpportunityService } from '../../src/backend/services/opportunityService';
import { InMemoryOpportunityRepository } from '../helpers/inMemoryOpportunityRepository';

const validInput = {
  title: 'Beach clean-up',
  description: 'Collect plastic along the shore',
  date: '2026-12-20',
  places: 20,
};

describe('OpportunityService.create', () => {
  let repository: InMemoryOpportunityRepository;
  let service: OpportunityService;

  beforeEach(() => {
    repository = new InMemoryOpportunityRepository();
    service = new OpportunityService(repository);
  });

  it('saves a valid opportunity for the logged-in NGO', async () => {
    const created = await service.create(7, validInput);

    expect(created).toMatchObject({
      id: 1,
      ngoId: 7,
      title: 'Beach clean-up',
      description: 'Collect plastic along the shore',
      places: 20,
    });
    expect(created.date).toBe(new Date('2026-12-20').toISOString());
    expect(repository.items).toHaveLength(1);
  });

  it('trims title and description', async () => {
    const created = await service.create(7, { ...validInput, title: '  Beach clean-up  ' });
    expect(created.title).toBe('Beach clean-up');
  });

  it('ignores an ngoId sent in the body (ownership comes from the login)', async () => {
    const created = await service.create(7, { ...validInput, ngoId: 999 });
    expect(created.ngoId).toBe(7);
  });

  it('allows a date in the past (needed to confirm hours after the activity)', async () => {
    await expect(service.create(7, { ...validInput, date: '2020-01-01' })).resolves.toBeDefined();
  });

  describe('validation: nothing is saved and the reason is reported', () => {
    const rejects = async (input: unknown, message: string) => {
      const error = await service.create(7, input).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).issues.map((i) => i.message)).toContain(message);
      expect(repository.items).toHaveLength(0);
    };

    it('rejects an empty title', () => rejects({ ...validInput, title: '' }, 'Title is required'));
    it('rejects a whitespace-only title', () =>
      rejects({ ...validInput, title: '   ' }, 'Title is required'));
    it('rejects a missing title', () => {
      const withoutTitle: Partial<typeof validInput> = { ...validInput };
      delete withoutTitle.title;
      return rejects(withoutTitle, 'Title is required');
    });
    it('rejects a missing description', () =>
      rejects({ ...validInput, description: '' }, 'Description is required'));
    it('rejects 0 places', () =>
      rejects({ ...validInput, places: 0 }, 'Places must be at least 1'));
    it('rejects negative places', () =>
      rejects({ ...validInput, places: -3 }, 'Places must be at least 1'));
    it('rejects fractional places', () =>
      rejects({ ...validInput, places: 2.5 }, 'Places must be a whole number'));
    it('rejects places that are not a number', () =>
      rejects({ ...validInput, places: 'ten' }, 'Places must be a whole number'));
    it('rejects an invalid date', () =>
      rejects({ ...validInput, date: 'not-a-date' }, 'Date must be a valid date'));
    it('rejects a missing body', () =>
      rejects(undefined, 'Invalid input: expected object, received undefined'));
  });
});

describe('OpportunityService.listOwn', () => {
  it('returns only the opportunities of that NGO', async () => {
    const service = new OpportunityService(new InMemoryOpportunityRepository());
    await service.create(7, validInput);
    await service.create(8, { ...validInput, title: 'Food drive' });

    const mine = await service.listOwn(7);

    expect(mine.map((o) => o.title)).toEqual(['Beach clean-up']);
  });
});
