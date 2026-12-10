import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, buildApplicationsApp, signUp } from '../helpers/applicationsTestApp';

/** "Now" in the applications test app is 2026-12-06 10:00 Cairo. */
const at = (day: string) => new Date(`${day}T06:00:00Z`);

async function setUp() {
  const { app, applications } = buildApplicationsApp();
  const ngo = await signUp(app, 'NGO', 'Green Cairo');
  const student = await signUp(app, 'STUDENT', 'Sara Ali');
  return { app, applications, ngo, student };
}

describe('GET /api/opportunities/open (VHT-25: the list a student applies from)', () => {
  it('lists upcoming opportunities soonest first with places left and my status', async () => {
    const { app, applications, ngo, student } = await setUp();
    applications.seedOpportunity({
      id: 1,
      ngoId: ngo.id,
      places: 3,
      date: at('2026-12-20'),
      title: 'Beach',
    });
    applications.seedOpportunity({
      id: 2,
      ngoId: ngo.id,
      places: 2,
      date: at('2026-12-10'),
      title: 'Food bank',
    });
    applications.seedApplication({ studentId: 99, opportunityId: 1, status: 'ACCEPTED' });
    applications.seedApplication({ studentId: student.id, opportunityId: 1 });

    const res = await request(app).get('/api/opportunities/open').set(bearer(student.token));

    expect(res.status).toBe(200);
    expect(res.body.map((o: { title: string }) => o.title)).toEqual(['Food bank', 'Beach']);
    expect(res.body[1]).toMatchObject({
      places: 3,
      placesLeft: 2,
      myStatus: 'APPLIED',
      ngoName: `NGO ${ngo.id}`,
    });
    expect(res.body[0]).toMatchObject({ placesLeft: 2, myStatus: null });
  });

  it('leaves out past and cancelled opportunities', async () => {
    const { app, applications, ngo, student } = await setUp();
    applications.seedOpportunity({ id: 1, ngoId: ngo.id, places: 3, date: at('2026-12-01') });
    applications.seedOpportunity({
      id: 2,
      ngoId: ngo.id,
      places: 3,
      date: at('2026-12-20'),
      cancelled: true,
    });

    const res = await request(app).get('/api/opportunities/open').set(bearer(student.token));

    expect(res.body).toEqual([]);
  });

  it('never shows negative places left', async () => {
    const { app, applications, ngo, student } = await setUp();
    applications.seedOpportunity({ id: 1, ngoId: ngo.id, places: 1, date: at('2026-12-20') });
    applications.seedApplication({ studentId: 98, opportunityId: 1, status: 'ACCEPTED' });
    applications.seedApplication({ studentId: 99, opportunityId: 1, status: 'ACCEPTED' });

    const res = await request(app).get('/api/opportunities/open').set(bearer(student.token));

    expect(res.body[0].placesLeft).toBe(0);
  });

  it('VHT-6: no token gets 401 and an NGO gets 403', async () => {
    const { app, ngo } = await setUp();
    expect((await request(app).get('/api/opportunities/open')).status).toBe(401);
    expect((await request(app).get('/api/opportunities/open').set(bearer(ngo.token))).status).toBe(
      403,
    );
  });
});
