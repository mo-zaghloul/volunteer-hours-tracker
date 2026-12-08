import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { addActivity, bearer, buildStretchApp, signUp } from '../helpers/stretchTestApp';

// The stretch test clock is 2026-12-06 10:00 in Cairo (08:00 UTC).
const TOMORROW_8AM_CAIRO = '2026-12-07T06:00:00Z';

describe('GET /api/me/reminders (REM-1)', () => {
  it('reminds me of an accepted activity starting within 24 hours, with date, time and location', async () => {
    const { app, reminders } = buildStretchApp();
    const me = await signUp(app, 'STUDENT', 'Sara Ali');
    addActivity(reminders, { studentId: me.id, opportunityId: 10, startsAt: TOMORROW_8AM_CAIRO });

    const res = await request(app).get('/api/me/reminders').set(bearer(me.token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        opportunityId: 10,
        title: 'Activity 10',
        startsAt: '2026-12-07T06:00:00.000Z',
        date: '2026-12-07',
        time: '08:00',
        location: 'Alexandria corniche',
      },
    ]);
  });

  it.each([
    ['starts in 3 days', { startsAt: '2026-12-09T06:00:00Z' }],
    ['application is pending', { startsAt: TOMORROW_8AM_CAIRO, status: 'APPLIED' }],
    ['application is rejected', { startsAt: TOMORROW_8AM_CAIRO, status: 'REJECTED' }],
    ['activity was cancelled', { startsAt: TOMORROW_8AM_CAIRO, cancelled: true }],
    ['activity already started', { startsAt: '2026-12-06T07:00:00Z' }],
  ])('shows no reminder when the %s', async (_case, activity) => {
    const { app, reminders } = buildStretchApp();
    const me = await signUp(app, 'STUDENT', 'Sara Ali');
    addActivity(reminders, { studentId: me.id, opportunityId: 10, ...activity });

    const res = await request(app).get('/api/me/reminders').set(bearer(me.token));

    expect(res.body).toEqual([]);
  });

  it('refuses an NGO with 403', async () => {
    const { app } = buildStretchApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    expect((await request(app).get('/api/me/reminders').set(bearer(ngo.token))).status).toBe(403);
  });
});
