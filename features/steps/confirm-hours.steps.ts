import { Before, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import request from 'supertest';
import type { InMemoryHoursRepository } from '../../tests/helpers/inMemoryHoursRepository';
import {
  addApplication,
  addEntry,
  bearer,
  buildHoursApp,
  signUp,
  TOMORROW,
  YESTERDAY,
} from '../../tests/helpers/hoursTestApp';

interface ApiResponse {
  status: number;
  body: {
    message?: string;
    issues?: { message: string }[];
    [key: string]: unknown;
  };
}

let app: ReturnType<typeof buildHoursApp>['app'];
let hours: InMemoryHoursRepository;
let ngo: { token: string; id: number };
let applications: Map<string, number>;
let nextApplicationId: number;
let opportunityDate: Date;
let response: ApiResponse;

Before(function () {
  ({ app, hours } = buildHoursApp());
  applications = new Map();
  nextApplicationId = 100;
});

/** "4" -> 4, "four" stays text, so the same step can send valid and invalid hours. */
const asHours = (text: string): number | string =>
  Number.isFinite(Number(text)) ? Number(text) : text;

Given('an NGO {string} ran an opportunity {word}', async function (name: string, when: string) {
  ngo = await signUp(app, 'NGO', name);
  opportunityDate = when === 'tomorrow' ? TOMORROW : YESTERDAY;
});

Given('{string} applied with status {string}', async function (student: string, status: string) {
  const user = await signUp(app, 'STUDENT', student);
  const id = nextApplicationId++;
  applications.set(student, id);
  addApplication(hours, {
    id,
    studentId: user.id,
    studentName: student,
    status,
    opportunityId: 10,
    ngoId: ngo.id,
    date: opportunityDate,
  });
});

Given('{string} has {float} confirmed hours that day', function (student: string, amount: number) {
  if (amount > 0) addEntry(hours, applications.get(student)!, amount);
});

When('the NGO views its volunteers', async function () {
  response = await request(app).get('/api/opportunities/10/volunteers').set(bearer(ngo.token));
});

const confirm = (student: string, amount: string, day: string) =>
  request(app)
    .post(`/api/applications/${applications.get(student)}/hours`)
    .set(bearer(ngo.token))
    .send({ date: day, hours: asHours(amount) });

When(
  'the NGO confirms {string} hours for {string}',
  async function (amount: string, student: string) {
    response = await confirm(student, amount, '2026-12-05');
  },
);

When(
  'the NGO confirms {string} hours for {string} on {string}',
  async function (amount: string, student: string, day: string) {
    response = await confirm(student, amount, day);
  },
);

Then('the volunteer list contains only {string}', function (student: string) {
  const volunteers = response.body as unknown as { studentName: string }[];
  assert.deepEqual(
    volunteers.map((v) => v.studentName),
    [student],
  );
});

Then(
  '{string} shows {int} confirmed hours and {int} hours remaining',
  function (student: string, confirmed: number, remaining: number) {
    const volunteers = response.body as unknown as {
      studentName: string;
      confirmedHours: number;
      remainingHours: number;
    }[];
    const row = volunteers.find((v) => v.studentName === student);
    assert.deepEqual([row?.confirmedHours, row?.remainingHours], [confirmed, remaining]);
  },
);

Then('the NGO sees {string}', function (expected: string) {
  if (expected === 'Hours confirmed') {
    assert.equal(response.status, 201);
  } else {
    assert.notEqual(response.status, 201);
    assert.equal(response.body.message ?? response.body.issues?.[0]?.message, expected);
  }
});

const otherNgos = new Map<string, { token: string; id: number }>();

Given('another NGO {string}', async function (name: string) {
  otherNgos.set(name, await signUp(app, 'NGO', name));
});

When(
  '{string} confirms {string} hours for {string}',
  async function (ngoName: string, amount: string, student: string) {
    response = await request(app)
      .post(`/api/applications/${applications.get(student)}/hours`)
      .set(bearer(otherNgos.get(ngoName)!.token))
      .send({ date: '2026-12-05', hours: asHours(amount) });
  },
);

Then('no hours are saved', function () {
  assert.equal(hours.entries.length, 0);
});
