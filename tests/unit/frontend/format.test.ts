import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDateTime,
  formatHours,
  todayInCairo,
} from '../../../src/frontend/src/lib/format';

describe('format (VHT-52)', () => {
  it('shows days and times in Cairo time', () => {
    expect(formatDate('2026-11-20')).toBe('20 Nov 2026');
    expect(formatDate('2026-12-06T22:30:00Z')).toBe('7 Dec 2026'); // already the 7th in Cairo
    expect(formatDateTime('2026-12-07T06:00:00Z')).toBe('7 Dec 2026, 08:00');
  });

  it.each([
    [1, '1 hour'],
    [6.5, '6.5 hours'],
    [0, '0 hours'],
  ])('formats %s hours', (hours, text) => {
    expect(formatHours(hours)).toBe(text);
  });
});

describe('todayInCairo (VHT-53)', () => {
  it('uses the Cairo day, not the UTC day', () => {
    expect(todayInCairo(new Date('2026-12-06T08:00:00Z'))).toBe('2026-12-06');
    expect(todayInCairo(new Date('2026-12-06T22:30:00Z'))).toBe('2026-12-07');
  });
});
