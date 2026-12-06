import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { addHours, bearer, buildStretchApp, signUp } from '../helpers/stretchTestApp';
import type { StretchApp } from '../helpers/stretchTestApp';

async function student(app: StretchApp, name: string, faculty = 'Engineering') {
  return signUp(app, 'STUDENT', name, { faculty });
}

describe('GET /api/leaderboards/faculty (LEAD-1)', () => {
  it('ranks the faculty by confirmed hours, ties sharing a rank', async () => {
    const { app, certificates } = buildStretchApp();
    const hours = { Aya: 24, Badr: 16, Calla: 16, Dina: 8 };
    let me = { token: '', id: 0 };
    for (const [name, h] of Object.entries(hours)) {
      me = await student(app, name);
      addHours(certificates, { studentId: me.id, opportunityId: 1, hours: h });
    }

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(me.token));

    expect(res.status).toBe(200);
    expect(res.body.faculty).toBe('Engineering');
    expect(res.body.rows.map((r: { rank: number }) => r.rank)).toEqual([1, 2, 2, 4]);
    expect(res.body.rows[0]).toMatchObject({ studentName: 'Aya', hours: 24 });
  });

  it('leaves out pending-only students and other faculties', async () => {
    const { app, certificates } = buildStretchApp();
    const me = await student(app, 'Aya');
    const pending = await student(app, 'Badr');
    const other = await student(app, 'Calla', 'Business');
    addHours(certificates, { studentId: me.id, opportunityId: 1, hours: 4 });
    addHours(certificates, { studentId: pending.id, opportunityId: 1, hours: 6, confirmed: false });
    addHours(certificates, { studentId: other.id, opportunityId: 1, hours: 8 });

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(me.token));

    expect(res.body.rows.map((r: { studentName: string }) => r.studentName)).toEqual(['Aya']);
  });

  it('shows only the top 10', async () => {
    const { app, certificates } = buildStretchApp();
    let me = { token: '', id: 0 };
    for (let i = 1; i <= 12; i++) {
      me = await student(app, `Student ${String(i).padStart(2, '0')}`);
      addHours(certificates, { studentId: me.id, opportunityId: 1, hours: i });
    }

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(me.token));

    expect(res.body.rows).toHaveLength(10);
    expect(res.body.rows[0].hours).toBe(12);
  });

  it('returns no rows when nobody in the faculty has confirmed hours', async () => {
    const { app } = buildStretchApp();
    const me = await student(app, 'Aya');
    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(me.token));
    expect(res.body).toEqual({ faculty: 'Engineering', rows: [] });
  });

  it('refuses an NGO with 403', async () => {
    const { app } = buildStretchApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    expect(
      (await request(app).get('/api/leaderboards/faculty').set(bearer(ngo.token))).status,
    ).toBe(403);
  });
});
