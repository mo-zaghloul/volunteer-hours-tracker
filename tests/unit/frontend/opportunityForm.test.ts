import { describe, expect, it } from 'vitest';
import { toOpportunityInput } from '../../../src/frontend/src/lib/opportunityForm';

describe('toOpportunityInput (VHT-52)', () => {
  it('sends the date as an ISO instant and places as a number', () => {
    const input = toOpportunityInput({
      title: 'Beach clean-up',
      description: 'Bring gloves',
      date: '2026-12-20T08:00',
      places: '12',
    });
    expect(input).toMatchObject({
      title: 'Beach clean-up',
      description: 'Bring gloves',
      places: 12,
    });
    expect(input.date).toMatch(/^2026-12-2\dT\d{2}:00:00\.000Z$/);
  });

  it('leaves bad values for the server to reject with a field error', () => {
    const input = toOpportunityInput({ title: '', description: '', date: '', places: '' });
    expect(input.date).toBe('');
    expect(input.places).toBeNaN();
  });
});
