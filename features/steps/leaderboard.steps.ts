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
