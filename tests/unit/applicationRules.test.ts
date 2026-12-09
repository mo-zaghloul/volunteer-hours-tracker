import { describe, expect, it } from 'vitest';
import { assertCanApply, assertCanDecide } from '../../src/backend/services/applicationRules';

describe('assertCanApply: VHT-25', () => {
  const base = { alreadyApplied: false, acceptedCount: 0, places: 5 };

  it('lets a student apply when there are free places', () => {
    expect(() => assertCanApply(base)).not.toThrow();
  });

  it('refuses a second application with "You already applied"', () => {
    expect(() => assertCanApply({ ...base, alreadyApplied: true })).toThrow('You already applied');
  });

  it('refuses with "No places left" when accepted volunteers fill the places', () => {
    expect(() => assertCanApply({ ...base, acceptedCount: 5 })).toThrow('No places left');
  });

  it('still lets a student apply when one place is left', () => {
    expect(() => assertCanApply({ ...base, acceptedCount: 4 })).not.toThrow();
  });

  it('reports "You already applied" first when both rules fail (fixed order)', () => {
    expect(() => assertCanApply({ alreadyApplied: true, acceptedCount: 5, places: 5 })).toThrow(
      'You already applied',
    );
  });
});

describe('assertCanDecide: VHT-27 (accept) and VHT-28 (reject)', () => {
  const base = { status: 'APPLIED', decision: 'ACCEPTED' as const, acceptedCount: 0, places: 2 };

  it('VHT-27: accepts a pending application when a place is free', () => {
    expect(() => assertCanDecide(base)).not.toThrow();
  });

  it('VHT-27: refuses to accept with "No places left" when all places are taken', () => {
    expect(() => assertCanDecide({ ...base, acceptedCount: 2 })).toThrow('No places left');
  });

  it('VHT-28: rejects a pending application', () => {
    expect(() => assertCanDecide({ ...base, decision: 'REJECTED' })).not.toThrow();
  });

  it('VHT-28: rejecting is allowed even when the opportunity is full', () => {
    expect(() =>
      assertCanDecide({ ...base, decision: 'REJECTED', acceptedCount: 2 }),
    ).not.toThrow();
  });

  it.each(['ACCEPTED', 'REJECTED'])('refuses an application that is already %s', (status) => {
    expect(() => assertCanDecide({ ...base, status })).toThrow(
      'This application was already decided',
    );
  });
});
