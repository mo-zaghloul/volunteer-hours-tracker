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
