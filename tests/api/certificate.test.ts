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

describe('Certificate codes (CERT-3)', () => {
  it('a student issues a certificate and anyone can verify it without signing in', async () => {
    const { app, certificates } = buildStretchApp();
    const student = await signUp(app, 'STUDENT', 'Sara Ali');
    addHours(certificates, { studentId: student.id, opportunityId: 10, hours: 6 });

    const issued = await request(app).post('/api/me/certificates').set(bearer(student.token));
    const checked = await request(app).get(`/api/certificates/${issued.body.code}`);

    expect(issued.status).toBe(201);
    expect(checked.status).toBe(200);
    expect(checked.body).toMatchObject({ studentName: 'Sara Ali', totalHours: 6 });
  });

  it('answers 404 "Certificate not found" for an unknown code', async () => {
    const { app } = buildStretchApp();
    const res = await request(app).get('/api/certificates/VHT-NOPE-NOPE');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Certificate not found');
  });
});
