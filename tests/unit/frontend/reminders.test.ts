import { describe, expect, it } from 'vitest';
import { reminderText, toSettingsInput } from '../../../src/frontend/src/lib/reminders';

const reminder = {
  opportunityId: 10,
  title: 'Beach clean-up',
  startsAt: '2026-12-07T06:00:00.000Z',
  date: '2026-12-07',
  time: '08:00',
  location: 'Alexandria corniche' as string | null,
};

describe('reminders (VHT-57)', () => {
  it('shows title, date, time and location in one line', () => {
    expect(reminderText(reminder)).toBe('Beach clean-up, 7 Dec 2026 at 08:00, Alexandria corniche');
  });

  it('leaves the location out when the activity has none', () => {
    expect(reminderText({ ...reminder, location: null })).toBe(
      'Beach clean-up, 7 Dec 2026 at 08:00',
    );
  });

  it('sends the lead time as a number', () => {
    expect(toSettingsInput({ enabled: true, leadTimeHours: '2' })).toEqual({
      enabled: true,
      leadTimeHours: 2,
    });
    expect(toSettingsInput({ enabled: false, leadTimeHours: '' }).leadTimeHours).toBeNaN();
  });
});
