import { Before, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import request from 'supertest';
import type { FacultyLeaderboardDto } from '@vht/shared';
import type { InMemoryCertificateRepository } from '../../tests/helpers/inMemoryCertificateRepository';
import { addHours, bearer, buildStretchApp, signUp } from '../../tests/helpers/stretchTestApp';
import type { StretchApp } from '../../tests/helpers/stretchTestApp';

let app: StretchApp;
let certificates: InMemoryCertificateRepository;
let leaderboard: FacultyLeaderboardDto;
let studentCount: number;
let me: { token: string; id: number };

const numbers = (list: string) => list.split(',').map((n) => Number(n.trim()));

Before({ tags: '@leaderboard' }, function () {
  ({ app, certificates } = buildStretchApp());
  studentCount = 0;
});

Given(
  'the faculty {string} has students with confirmed hours {}',
  async function (faculty: string, hours: string) {
    for (const h of numbers(hours)) {
      const student = await signUp(app, 'STUDENT', `Student ${++studentCount}`, { faculty });
      addHours(certificates, { studentId: student.id, opportunityId: 1, hours: h });
    }
  },
);

When('a student of {string} opens the leaderboard', async function (faculty: string) {
  const viewer = await signUp(app, 'STUDENT', `Viewer ${++studentCount}`, { faculty });
  const res = await request(app).get('/api/leaderboards/faculty').set(bearer(viewer.token));
  assert.equal(res.status, 200);
  leaderboard = res.body;
});

Then('the ranks shown are {}', function (ranks: string) {
  assert.deepEqual(
    leaderboard.rows.map((r) => r.rank),
    numbers(ranks),
  );
});

Given(
  'I am a student of {string} with {float} confirmed hours',
  async function (faculty: string, hours: number) {
    me = await signUp(app, 'STUDENT', 'Me Myself', { faculty });
    if (hours > 0) addHours(certificates, { studentId: me.id, opportunityId: 1, hours });
  },
);

When('I open the leaderboard', async function () {
  const res = await request(app).get('/api/leaderboards/faculty').set(bearer(me.token));
  assert.equal(res.status, 200);
  leaderboard = res.body;
});

Then('I see the top 10 and {string}', function (line: string) {
  assert.equal(leaderboard.rows.length, 10);
  assert.ok(leaderboard.me && !leaderboard.me.inTopTen);
  assert.equal(`Your rank: ${leaderboard.me.rank}, ${leaderboard.me.hours} hours`, line);
});

Given('I opt out of the leaderboard', async function () {
  const res = await request(app)
    .put('/api/me/leaderboard-opt-out')
    .set(bearer(me.token))
    .send({ optOut: true });
  assert.equal(res.status, 200);
});

Then('I am not on the leaderboard', function () {
  assert.ok(leaderboard.rows.every((r) => r.studentId !== me.id));
});

When('a coordinator opens the leaderboard of {string}', async function (faculty: string) {
  const coordinator = await signUp(app, 'COORDINATOR', 'Dr Mona');
  const res = await request(app)
    .get('/api/leaderboards/faculty')
    .query({ faculty })
    .set(bearer(coordinator.token));
  assert.equal(res.status, 200);
  leaderboard = res.body;
});

Then(
  'a student of {string} is refused the leaderboard of {string}',
  async function (own: string, other: string) {
    const viewer = await signUp(app, 'STUDENT', `Viewer ${++studentCount}`, { faculty: own });
    const res = await request(app)
      .get('/api/leaderboards/faculty')
      .query({ faculty: other })
      .set(bearer(viewer.token));
    assert.equal(res.status, 403);
  },
);
