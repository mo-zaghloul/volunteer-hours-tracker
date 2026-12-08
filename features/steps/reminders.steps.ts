import { Before, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import request from 'supertest';
import type { ReminderDto } from '@vht/shared';
import type { InMemoryReminderRepository } from '../../tests/helpers/inMemoryReminderRepository';
import {
  addActivity,
  bearer,
  buildStretchApp,
  NOW,
  signUp,
} from '../../tests/helpers/stretchTestApp';
import type { StretchApp } from '../../tests/helpers/stretchTestApp';

let app: StretchApp;
let reminders: InMemoryReminderRepository;
let me: { token: string; id: number };
let shown: ReminderDto[];

const startsIn = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000).toISOString();

Before({ tags: '@reminders' }, async function () {
  ({ app, reminders } = buildStretchApp());
  me = await signUp(app, 'STUDENT', 'Sara Ali');
});

Given('I am accepted for an activity that starts in {float} hours', function (hours: number) {
  addActivity(reminders, { studentId: me.id, opportunityId: 10, startsAt: startsIn(hours) });
});

Given(
  'my application for an activity that starts in {float} hours is {string}',
  function (hours: number, status: string) {
    addActivity(reminders, {
      studentId: me.id,
      opportunityId: 10,
      startsAt: startsIn(hours),
      status,
    });
  },
);

When('I open the app', async function () {
  const res = await request(app).get('/api/me/reminders').set(bearer(me.token));
  assert.equal(res.status, 200);
  shown = res.body;
});

Then('I see {int} reminders', function (count: number) {
  assert.equal(shown.length, count);
});
