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

interface Volunteer {
  studentName: string;
  confirmedHours: number;
  remainingHours: number;
}

let app: ReturnType<typeof buildHoursApp>['app'];
let hours: InMemoryHoursRepository;
let ngo: { token: string; id: number };
let applications: Map<string, number>;
let nextApplicationId: number;
let opportunityDate: Date;
let volunteers: Volunteer[];

Before(function () {
  ({ app, hours } = buildHoursApp());
  applications = new Map();
  nextApplicationId = 100;
});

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
  const response = await request(app)
    .get('/api/opportunities/10/volunteers')
    .set(bearer(ngo.token));
  assert.equal(response.status, 200);
  volunteers = response.body as Volunteer[];
});

Then('the volunteer list contains only {string}', function (student: string) {
  assert.deepEqual(
    volunteers.map((v) => v.studentName),
    [student],
  );
});

Then(
  '{string} shows {int} confirmed hours and {int} hours remaining',
  function (student: string, confirmed: number, remaining: number) {
    const row = volunteers.find((v) => v.studentName === student);
    assert.deepEqual([row?.confirmedHours, row?.remainingHours], [confirmed, remaining]);
  },
);
