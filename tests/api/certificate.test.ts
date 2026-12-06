import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { addHours, bearer, buildStretchApp, signUp } from '../helpers/stretchTestApp';

describe('GET /api/me/certificate (CERT-1)', () => {
  it('returns the signed-in student certificate', async () => {
    const { app, certificates } = buildStretchApp();
    const student = await signUp(app, 'STUDENT', 'Sara Ali', { faculty: 'Engineering' });
    addHours(certificates, { studentId: student.id, opportunityId: 10, hours: 6 });

    const res = await request(app).get('/api/me/certificate').set(bearer(student.token));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      studentName: 'Sara Ali',
      faculty: 'Engineering',
      totalHours: 6,
    });
  });

  it.each(['NGO', 'COORDINATOR'] as const)('refuses a signed-in %s with 403', async (role) => {
    const { app } = buildStretchApp();
    const user = await signUp(app, role, 'Someone Else');

    const res = await request(app).get('/api/me/certificate').set(bearer(user.token));

    expect(res.status).toBe(403);
  });

  it('refuses a request without a token with 401', async () => {
    const { app } = buildStretchApp();
    expect((await request(app).get('/api/me/certificate')).status).toBe(401);
  });
});
