import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, buildApplicationsApp, signUp } from '../helpers/applicationsTestApp';

/** An NGO that owns opportunity 10 with the given number of places, plus a student. */
async function setUp(places = 1) {
  const { app, applications } = buildApplicationsApp();
  const ngo = await signUp(app, 'NGO', 'Green Cairo');
  const student = await signUp(app, 'STUDENT', 'Sara Ali');
  applications.seedOpportunity({ id: 10, ngoId: ngo.id, places });
  return { app, applications, ngo, student };
}

describe('POST /api/opportunities/:opportunityId/applications (VHT-25)', () => {
  it('answers 201 and status APPLIED for a student', async () => {
    const { app, student } = await setUp();
    const res = await request(app)
      .post('/api/opportunities/10/applications')
      .set(bearer(student.token));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ opportunityId: 10, studentId: student.id, status: 'APPLIED' });
  });

  it('answers 409 "You already applied" the second time', async () => {
    const { app, student } = await setUp();
    await request(app).post('/api/opportunities/10/applications').set(bearer(student.token));
    const res = await request(app)
      .post('/api/opportunities/10/applications')
      .set(bearer(student.token));
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'CONFLICT', message: 'You already applied' });
  });

  it('answers 409 "No places left" when the opportunity is full', async () => {
    const { app, applications, student } = await setUp(1);
    applications.seedApplication({ studentId: 500, opportunityId: 10, status: 'ACCEPTED' });
    const res = await request(app)
      .post('/api/opportunities/10/applications')
      .set(bearer(student.token));
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('No places left');
  });

  it('answers 404 for an unknown opportunity and for an id that is not a number', async () => {
    const { app, student } = await setUp();
    const missing = await request(app)
      .post('/api/opportunities/999/applications')
      .set(bearer(student.token));
    expect(missing.status).toBe(404);
    const bad = await request(app)
      .post('/api/opportunities/abc/applications')
      .set(bearer(student.token));
    expect(bad.status).toBe(404);
  });

  it('VHT-6: no token gets 401 and an NGO gets 403', async () => {
    const { app, ngo } = await setUp();
    expect((await request(app).post('/api/opportunities/10/applications')).status).toBe(401);
    const asNgo = await request(app)
      .post('/api/opportunities/10/applications')
      .set(bearer(ngo.token));
    expect(asNgo.status).toBe(403);
  });
});

describe('POST /api/applications/:applicationId/decision (VHT-27 accept)', () => {
  it('answers 200 and ACCEPTED when the owning NGO accepts', async () => {
    const { app, applications, ngo, student } = await setUp();
    const pending = applications.seedApplication({ studentId: student.id, opportunityId: 10 });
    const res = await request(app)
      .post(`/api/applications/${pending.id}/decision`)
      .set(bearer(ngo.token))
      .send({ decision: 'ACCEPTED' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ACCEPTED');
  });

  it('answers 409 "No places left" when accepting into a full opportunity', async () => {
    const { app, applications, ngo, student } = await setUp(1);
    applications.seedApplication({ studentId: 500, opportunityId: 10, status: 'ACCEPTED' });
    const pending = applications.seedApplication({ studentId: student.id, opportunityId: 10 });
    const res = await request(app)
      .post(`/api/applications/${pending.id}/decision`)
      .set(bearer(ngo.token))
      .send({ decision: 'ACCEPTED' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'CONFLICT', message: 'No places left' });
  });

  it('answers 403 for another NGO and for a student', async () => {
    const { app, applications, student } = await setUp();
    const otherNgo = await signUp(app, 'NGO', 'Other Ngo');
    const pending = applications.seedApplication({ studentId: student.id, opportunityId: 10 });
    const url = `/api/applications/${pending.id}/decision`;
    const body = { decision: 'ACCEPTED' };
    const asOther = await request(app).post(url).set(bearer(otherNgo.token)).send(body);
    expect(asOther.status).toBe(403);
    expect(asOther.body.error).toBe('FORBIDDEN');
    const asStudent = await request(app).post(url).set(bearer(student.token)).send(body);
    expect(asStudent.status).toBe(403);
  });

  it('answers 400 for an invalid decision and 404 for an unknown application', async () => {
    const { app, applications, ngo, student } = await setUp();
    const pending = applications.seedApplication({ studentId: student.id, opportunityId: 10 });
    const bad = await request(app)
      .post(`/api/applications/${pending.id}/decision`)
      .set(bearer(ngo.token))
      .send({ decision: 'MAYBE' });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe('VALIDATION_ERROR');
    const missing = await request(app)
      .post('/api/applications/999/decision')
      .set(bearer(ngo.token))
      .send({ decision: 'ACCEPTED' });
    expect(missing.status).toBe(404);
  });
});

describe('GET /api/opportunities/:opportunityId/applications (NGO applicants)', () => {
  it('answers 200 with the applicants, filtered by ?status=', async () => {
    const { app, applications, ngo } = await setUp();
    applications.seedApplication({ studentId: 7, opportunityId: 10 });
    applications.seedApplication({ studentId: 8, opportunityId: 10, status: 'REJECTED' });
    const all = await request(app).get('/api/opportunities/10/applications').set(bearer(ngo.token));
    expect(all.body).toHaveLength(2);
    const rejected = await request(app)
      .get('/api/opportunities/10/applications?status=REJECTED')
      .set(bearer(ngo.token));
    expect(rejected.body.map((a: { studentId: number }) => a.studentId)).toEqual([8]);
  });

  it('answers 400 for an unknown status and 403 for another NGO', async () => {
    const { app, ngo } = await setUp();
    const otherNgo = await signUp(app, 'NGO', 'Other Ngo');
    const bad = await request(app)
      .get('/api/opportunities/10/applications?status=WHATEVER')
      .set(bearer(ngo.token));
    expect(bad.status).toBe(400);
    const forbidden = await request(app)
      .get('/api/opportunities/10/applications')
      .set(bearer(otherNgo.token));
    expect(forbidden.status).toBe(403);
  });
});

describe('POST /api/applications/:applicationId/decision (VHT-28 reject)', () => {
  it('answers 200 and REJECTED when the owning NGO rejects', async () => {
    const { app, applications, ngo, student } = await setUp();
    const pending = applications.seedApplication({ studentId: student.id, opportunityId: 10 });
    const res = await request(app)
      .post(`/api/applications/${pending.id}/decision`)
      .set(bearer(ngo.token))
      .send({ decision: 'REJECTED' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('REJECTED');
  });

  it('answers 409 when the application was already decided', async () => {
    const { app, applications, ngo, student } = await setUp();
    const decided = applications.seedApplication({
      studentId: student.id,
      opportunityId: 10,
      status: 'ACCEPTED',
    });
    const res = await request(app)
      .post(`/api/applications/${decided.id}/decision`)
      .set(bearer(ngo.token))
      .send({ decision: 'REJECTED' });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('This application was already decided');
  });
});

describe('GET /api/me/applications (VHT-29)', () => {
  it('answers 200 with my applications, [] when I have none', async () => {
    const { app, applications, student } = await setUp();
    const empty = await request(app).get('/api/me/applications').set(bearer(student.token));
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);
    applications.seedApplication({ studentId: student.id, opportunityId: 10 });
    const res = await request(app).get('/api/me/applications').set(bearer(student.token));
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ status: 'APPLIED', opportunityId: 10 });
  });

  it('VHT-6: no token gets 401 and an NGO gets 403', async () => {
    const { app, ngo } = await setUp();
    expect((await request(app).get('/api/me/applications')).status).toBe(401);
    expect((await request(app).get('/api/me/applications').set(bearer(ngo.token))).status).toBe(
      403,
    );
  });
});
