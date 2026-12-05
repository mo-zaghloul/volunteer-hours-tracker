import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  addApplication,
  addEntry,
  bearer,
  buildHoursApp,
  signUp,
  TOMORROW,
  YESTERDAY,
} from '../helpers/hoursTestApp';

describe('GET /api/opportunities/:opportunityId/volunteers (VHT-13)', () => {
  it('returns the accepted volunteers with their confirmed hours to the NGO', async () => {
    const { app, hours } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    addApplication(hours, { id: 100, opportunityId: 10, ngoId: ngo.id, date: YESTERDAY });
    addApplication(hours, {
      id: 101,
      status: 'REJECTED',
      opportunityId: 10,
      ngoId: ngo.id,
      date: YESTERDAY,
    });
    addEntry(hours, 100, 4);

    const res = await request(app).get('/api/opportunities/10/volunteers').set(bearer(ngo.token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      applicationId: 100,
      studentName: 'Sara Ali',
      confirmedHours: 4,
    });
  });

  it('VHT-17: shows the remaining allowance so the NGO can disable the input at 0', async () => {
    const { app, hours } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    addApplication(hours, { id: 100, opportunityId: 10, ngoId: ngo.id, date: YESTERDAY });
    addApplication(hours, {
      id: 101,
      studentId: 2,
      opportunityId: 10,
      ngoId: ngo.id,
      date: YESTERDAY,
    });
    addEntry(hours, 100, 6);
    addEntry(hours, 101, 8);

    const res = await request(app).get('/api/opportunities/10/volunteers').set(bearer(ngo.token));

    expect(res.body.map((v: { remainingHours: number }) => v.remainingHours)).toEqual([2, 0]);
  });

  it('answers 404 for an unknown opportunity', async () => {
    const { app } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');

    const res = await request(app).get('/api/opportunities/999/volunteers').set(bearer(ngo.token));

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });

  it('answers 404 for an id that is not a number', async () => {
    const { app } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    expect(
      (await request(app).get('/api/opportunities/abc/volunteers').set(bearer(ngo.token))).status,
    ).toBe(404);
  });

  it('VHT-6: a student gets 403 and no token gets 401', async () => {
    const { app } = buildHoursApp();
    const student = await signUp(app, 'STUDENT', 'Sara Ali');
    expect(
      (await request(app).get('/api/opportunities/10/volunteers').set(bearer(student.token)))
        .status,
    ).toBe(403);
    expect((await request(app).get('/api/opportunities/10/volunteers')).status).toBe(401);
  });
});

describe('POST /api/applications/:applicationId/hours (VHT-14a)', () => {
  it('confirms 4 hours and answers 201 with the saved entry', async () => {
    const { app, hours } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    addApplication(hours, { id: 100, opportunityId: 10, ngoId: ngo.id, date: YESTERDAY });

    const res = await request(app)
      .post('/api/applications/100/hours')
      .set(bearer(ngo.token))
      .send({ date: '2026-12-05', hours: 4 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ applicationId: 100, date: '2026-12-05', hours: 4 });
    expect(res.body.confirmedAt).toBeTruthy();
    expect(hours.entries).toHaveLength(1);
  });

  it('answers 404 for an unknown application', async () => {
    const { app } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    const res = await request(app)
      .post('/api/applications/999/hours')
      .set(bearer(ngo.token))
      .send({ date: '2026-12-05', hours: 4 });
    expect(res.status).toBe(404);
  });
});

describe('POST /api/applications/:applicationId/hours validation (VHT-14b)', () => {
  const setup = async () => {
    const { app, hours } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    addApplication(hours, { id: 100, opportunityId: 10, ngoId: ngo.id, date: YESTERDAY });
    const send = (body: object) =>
      request(app).post('/api/applications/100/hours').set(bearer(ngo.token)).send(body);
    return { hours, send };
  };

  it.each([0, -3, 'four'])(
    'hours %j answers 400 with a field message and saves nothing',
    async (value) => {
      const { hours, send } = await setup();
      const res = await send({ date: '2026-12-05', hours: value });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('VALIDATION_ERROR');
      expect(res.body.issues[0].field).toBe('hours');
      expect(hours.entries).toHaveLength(0);
    },
  );

  it('a missing body answers 400', async () => {
    const { send } = await setup();
    expect((await send({})).status).toBe(400);
  });

  it('1.5 hours is accepted', async () => {
    const { send } = await setup();
    const res = await send({ date: '2026-12-05', hours: 1.5 });
    expect(res.status).toBe(201);
    expect(res.body.hours).toBe(1.5);
  });
});

describe('POST /api/applications/:applicationId/hours daily limit (VHT-15)', () => {
  const setup = async (alreadyConfirmed: number, pending = 0) => {
    const { app, hours } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    addApplication(hours, { id: 100, opportunityId: 10, ngoId: ngo.id, date: YESTERDAY });
    if (alreadyConfirmed) addEntry(hours, 100, alreadyConfirmed);
    if (pending) addEntry(hours, 100, pending, false);
    const send = (amount: number) =>
      request(app)
        .post('/api/applications/100/hours')
        .set(bearer(ngo.token))
        .send({ date: '2026-12-05', hours: amount });
    return { hours, send };
  };

  it('6 confirmed + 3 more answers 422 "Daily limit of 8 hours exceeded" and saves nothing', async () => {
    const { hours, send } = await setup(6);
    const res = await send(3);
    expect(res.status).toBe(422);
    expect(res.body).toEqual({
      error: 'DAILY_LIMIT_EXCEEDED',
      message: 'Daily limit of 8 hours exceeded',
    });
    expect(hours.entries).toHaveLength(1);
  });

  it('6 confirmed + 2 more is accepted (total 8)', async () => {
    const { hours, send } = await setup(6);
    expect((await send(2)).status).toBe(201);
    expect(hours.entries).toHaveLength(2);
  });

  it('8.5 hours in one entry is rejected', async () => {
    const { send } = await setup(0);
    expect((await send(8.5)).status).toBe(422);
  });

  it('pending hours do not use up the allowance', async () => {
    const { send } = await setup(0, 7);
    expect((await send(8)).status).toBe(201);
  });
});

describe('POST /api/applications/:applicationId/hours impossible confirmations (VHT-16)', () => {
  const setup = async (options: { status?: string; date?: Date } = {}) => {
    const { app, hours } = buildHoursApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    addApplication(hours, {
      id: 100,
      status: options.status,
      opportunityId: 10,
      ngoId: ngo.id,
      date: options.date ?? YESTERDAY,
    });
    const send = (day: string) =>
      request(app)
        .post('/api/applications/100/hours')
        .set(bearer(ngo.token))
        .send({ date: day, hours: 4 });
    return { hours, send };
  };

  it('a future opportunity answers 422 "Activity has not happened yet"', async () => {
    const { hours, send } = await setup({ date: TOMORROW });
    const res = await send('2026-12-07');
    expect(res.status).toBe(422);
    expect(res.body).toEqual({
      error: 'ACTIVITY_NOT_HAPPENED',
      message: 'Activity has not happened yet',
    });
    expect(hours.entries).toHaveLength(0);
  });

  it.each(['APPLIED', 'REJECTED'])(
    'a student whose application is %s is refused',
    async (status) => {
      const { hours, send } = await setup({ status });
      const res = await send('2026-12-05');
      expect(res.status).toBe(422);
      expect(res.body.error).toBe('APPLICATION_NOT_ACCEPTED');
      expect(hours.entries).toHaveLength(0);
    },
  );

  it('a date other than the opportunity date is refused', async () => {
    const { hours, send } = await setup();
    const res = await send('2026-12-04');
    expect(res.status).toBe(422);
    expect(res.body.error).toBe('DATE_NOT_OPPORTUNITY_DATE');
    expect(hours.entries).toHaveLength(0);
  });
});

describe('VHT-18: only the owning NGO can confirm', () => {
  const setup = async () => {
    const { app, hours } = buildHoursApp();
    const owner = await signUp(app, 'NGO', 'Green Cairo');
    const other = await signUp(app, 'NGO', 'Helping Hands');
    const student = await signUp(app, 'STUDENT', 'Sara Ali');
    addApplication(hours, {
      id: 100,
      studentId: student.id,
      opportunityId: 10,
      ngoId: owner.id,
      date: YESTERDAY,
    });
    const confirm = (token?: string) => {
      const req = request(app).post('/api/applications/100/hours');
      return (token ? req.set(bearer(token)) : req).send({ date: '2026-12-05', hours: 4 });
    };
    return { app, hours, owner, other, student, confirm };
  };

  it("NGO B calling confirm for NGO A's opportunity gets 403 and nothing is saved", async () => {
    const { hours, other, confirm } = await setup();
    const res = await confirm(other.token);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('FORBIDDEN');
    expect(hours.entries).toHaveLength(0);
  });

  it('a student token gets 403 and nothing is saved', async () => {
    const { hours, student, confirm } = await setup();
    expect((await confirm(student.token)).status).toBe(403);
    expect(hours.entries).toHaveLength(0);
  });

  it('no token gets 401', async () => {
    expect((await (await setup()).confirm()).status).toBe(401);
  });

  it('the owning NGO A can still confirm', async () => {
    const { hours, owner, confirm } = await setup();
    expect((await confirm(owner.token)).status).toBe(201);
    expect(hours.entries).toHaveLength(1);
  });

  it("NGO B cannot list NGO A's volunteers either", async () => {
    const { app, other } = await setup();
    const res = await request(app).get('/api/opportunities/10/volunteers').set(bearer(other.token));
    expect(res.status).toBe(403);
  });
});
