import { describe, expect, it } from 'vitest';
import { canDecide, placesText, statusLabel } from '../../src/frontend/src/lib/applications';

describe('statusLabel: VHT-29', () => {
  it('shows APPLIED as Pending, ACCEPTED as Accepted and REJECTED as Rejected', () => {
    expect(statusLabel('APPLIED')).toBe('Pending');
    expect(statusLabel('ACCEPTED')).toBe('Accepted');
    expect(statusLabel('REJECTED')).toBe('Rejected');
  });
});

describe('canDecide: VHT-27, VHT-28', () => {
  it('only a pending application can be accepted or rejected', () => {
    expect(canDecide('APPLIED')).toBe(true);
    expect(canDecide('ACCEPTED')).toBe(false);
    expect(canDecide('REJECTED')).toBe(false);
  });
});

describe('placesText: the student opportunity list', () => {
  it('shows places left, or Full when none are left', () => {
    expect(placesText(3, 5)).toBe('3 of 5 places left');
    expect(placesText(0, 2)).toBe('Full');
  });
});
