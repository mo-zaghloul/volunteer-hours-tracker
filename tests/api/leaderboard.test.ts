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
    expect(res.body).toEqual({ faculty: 'Engineering', rows: [], me: null, hidden: false });
  });

  it('refuses an NGO with 403', async () => {
    const { app } = buildStretchApp();
    const ngo = await signUp(app, 'NGO', 'Green Cairo');
    expect(
      (await request(app).get('/api/leaderboards/faculty').set(bearer(ngo.token))).status,
    ).toBe(403);
  });
});

describe('Own rank on the leaderboard (LEAD-2)', () => {
  async function facultyOf14(app: StretchApp, certificates: Parameters<typeof addHours>[0]) {
    const students = [];
    for (let i = 1; i <= 14; i++) {
      const s = await student(app, `Student ${String(i).padStart(2, '0')}`);
      addHours(certificates, { studentId: s.id, opportunityId: 1, hours: 20 - i }); // 19 ... 6
      students.push(s);
    }
    return students;
  }

  it('shows my rank and hours separately when I am outside the top 10', async () => {
    const { app, certificates } = buildStretchApp();
    const students = await facultyOf14(app, certificates);

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(students[13].token));

    expect(res.body.rows).toHaveLength(10);
    expect(res.body.me).toEqual({ rank: 14, hours: 6, inTopTen: false });
  });

  it('marks me as inside the top 10 so my row can be highlighted', async () => {
    const { app, certificates } = buildStretchApp();
    const students = await facultyOf14(app, certificates);

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(students[2].token));

    expect(res.body.me).toEqual({ rank: 3, hours: 17, inTopTen: true });
  });

  it('has no standing for me when I have no confirmed hours', async () => {
    const { app, certificates } = buildStretchApp();
    await facultyOf14(app, certificates);
    const newcomer = await student(app, 'Newcomer');

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(newcomer.token));

    expect(res.body.me).toBeNull();
  });
});

describe('Opting out of the leaderboard (LEAD-3)', () => {
  async function threeStudents(app: StretchApp, certificates: Parameters<typeof addHours>[0]) {
    const aya = await student(app, 'Aya');
    const badr = await student(app, 'Badr');
    const calla = await student(app, 'Calla');
    addHours(certificates, { studentId: aya.id, opportunityId: 1, hours: 20 });
    addHours(certificates, { studentId: badr.id, opportunityId: 1, hours: 10 });
    addHours(certificates, { studentId: calla.id, opportunityId: 1, hours: 5 });
    return { aya, badr, calla };
  }
  const optOut = (app: StretchApp, token: string, value: unknown) =>
    request(app).put('/api/me/leaderboard-opt-out').set(bearer(token)).send({ optOut: value });

  it('hides an opted-out student and recomputes the others ranks', async () => {
    const { app, certificates } = buildStretchApp();
    const { aya, calla } = await threeStudents(app, certificates);

    expect((await optOut(app, aya.token, true)).status).toBe(200);
    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(calla.token));

    expect(
      res.body.rows.map((r: { studentName: string; rank: number }) => [r.studentName, r.rank]),
    ).toEqual([
      ['Badr', 1],
      ['Calla', 2],
    ]);
  });

  it('tells the opted-out student they are hidden', async () => {
    const { app, certificates } = buildStretchApp();
    const { aya } = await threeStudents(app, certificates);
    await optOut(app, aya.token, true);

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(aya.token));

    expect(res.body).toMatchObject({ hidden: true, me: null });
  });

  it('shows the student again with the right rank after opting back in', async () => {
    const { app, certificates } = buildStretchApp();
    const { aya } = await threeStudents(app, certificates);
    await optOut(app, aya.token, true);
    await optOut(app, aya.token, false);

    const res = await request(app).get('/api/leaderboards/faculty').set(bearer(aya.token));

    expect(res.body).toMatchObject({ hidden: false, me: { rank: 1, hours: 20 } });
  });

  it('rejects a value that is not true or false with 400', async () => {
    const { app, certificates } = buildStretchApp();
    const { aya } = await threeStudents(app, certificates);
    expect((await optOut(app, aya.token, 'yes')).status).toBe(400);
  });
});

describe('Coordinator views any faculty leaderboard (LEAD-4)', () => {
  const board = (app: StretchApp, token: string, faculty?: string) =>
    request(app)
      .get('/api/leaderboards/faculty')
      .query(faculty ? { faculty } : {})
      .set(bearer(token));

  it('shows the chosen faculty with the same rules, opted-out students hidden', async () => {
    const { app, certificates, leaderboards } = buildStretchApp();
    const aya = await student(app, 'Aya', 'Business');
    const badr = await student(app, 'Badr', 'Business');
    addHours(certificates, { studentId: aya.id, opportunityId: 1, hours: 9 });
    addHours(certificates, { studentId: badr.id, opportunityId: 1, hours: 4 });
    leaderboards.optedOut.add(aya.id);
    const coordinator = await signUp(app, 'COORDINATOR', 'Dr Mona');

    const res = await board(app, coordinator.token, 'Business');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ faculty: 'Business', me: null });
    expect(res.body.rows).toEqual([{ rank: 1, studentId: badr.id, studentName: 'Badr', hours: 4 }]);
  });

  it('asks a coordinator to choose a faculty', async () => {
    const { app } = buildStretchApp();
    const coordinator = await signUp(app, 'COORDINATOR', 'Dr Mona');
    expect((await board(app, coordinator.token)).status).toBe(400);
  });

  it("refuses a student who asks for another faculty's leaderboard with 403", async () => {
    const { app } = buildStretchApp();
    const me = await student(app, 'Aya', 'Engineering');
    expect((await board(app, me.token, 'Business')).status).toBe(403);
    expect((await board(app, me.token, 'Engineering')).status).toBe(200);
  });
});
