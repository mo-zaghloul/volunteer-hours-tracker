import { Before, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import request from 'supertest';
import type { InMemoryApplicationRepository } from '../../tests/helpers/inMemoryApplicationRepository';
import { bearer, buildApplicationsApp, signUp } from '../../tests/helpers/applicationsTestApp';

const OPPORTUNITY_ID = 10;

interface User {
  token: string;
  id: number;
}

let app: ReturnType<typeof buildApplicationsApp>['app'];
let applications: InMemoryApplicationRepository;
let users: Map<string, User>;
let response: request.Response;
let applicationId = 0;
let listedCount = -1;

Before(function () {
  ({ app, applications } = buildApplicationsApp());
  users = new Map();
  applicationId = 0;
  listedCount = -1;
});

/** Registers a user through the real auth API, once per name. */
async function ensureUser(role: 'STUDENT' | 'NGO', name: string): Promise<User> {
  let user = users.get(name);
  if (!user) {
    user = await signUp(app, role, name);
    users.set(name, user);
  }
  return user;
}

Given(
  'the opportunity of NGO {string} has {int} places and {int} accepted volunteers',
  async function (ngoName: string, places: number, accepted: number) {
    const ngo = await ensureUser('NGO', ngoName);
    applications.seedOpportunity({ id: OPPORTUNITY_ID, ngoId: ngo.id, places });
    for (let i = 0; i < accepted; i++) {
      applications.seedApplication({
        studentId: 1000 + i,
        opportunityId: OPPORTUNITY_ID,
        status: 'ACCEPTED',
      });
    }
  },
);

Given(
  'the student {string} has {word} application for it',
  async function (name: string, article: string) {
    const student = await ensureUser('STUDENT', name);
    if (article === 'an') {
      applications.seedApplication({ studentId: student.id, opportunityId: OPPORTUNITY_ID });
    }
  },
);

Given(
  'the student {string} has an application with status {word}',
  async function (name: string, status: string) {
    const student = await ensureUser('STUDENT', name);
    applicationId = applications.seedApplication({
      studentId: student.id,
      opportunityId: OPPORTUNITY_ID,
      status,
    }).id;
  },
);

When('the student {string} sends an application', async function (name: string) {
  const student = await ensureUser('STUDENT', name);
  response = await request(app)
    .post(`/api/opportunities/${OPPORTUNITY_ID}/applications`)
    .set(bearer(student.token));
});

When(
  'the NGO {string} decides {word} for that application',
  async function (ngoName: string, decision: string) {
    const ngo = await ensureUser('NGO', ngoName);
    response = await request(app)
      .post(`/api/applications/${applicationId}/decision`)
      .set(bearer(ngo.token))
      .send({ decision });
  },
);

When('the student {string} opens their applications', async function (name: string) {
  const student = await ensureUser('STUDENT', name);
  const res = await request(app).get('/api/me/applications').set(bearer(student.token));
  assert.equal(res.status, 200);
  listedCount = (res.body as unknown[]).length;
});

Then(
  'the application request is answered with {int} and {string}',
  function (status: number, expected: string) {
    assert.equal(response.status, status);
    assert.equal(response.body.status ?? response.body.message, expected);
  },
);

Then('the list of applications has {int} entries', function (count: number) {
  assert.equal(listedCount, count);
});

// Browsing upcoming opportunities (the list a student applies from). "Now" is 2026-12-06.
let openList: { placesLeft: number; myStatus: string | null }[] = [];

Given('the opportunity takes place on {string}', function (day: string) {
  const opportunity = applications.opportunities.find((o) => o.id === OPPORTUNITY_ID);
  assert.ok(opportunity, 'seed the opportunity first');
  opportunity.date = new Date(`${day}T06:00:00Z`);
});

When('the student {string} opens the open opportunities', async function (name: string) {
  const student = await ensureUser('STUDENT', name);
  const res = await request(app).get('/api/opportunities/open').set(bearer(student.token));
  assert.equal(res.status, 200);
  openList = res.body;
});

Then(
  'the student sees {int} opportunity with {int} places left and status {string}',
  function (count: number, left: number, status: string) {
    assert.equal(openList.length, count);
    assert.equal(openList[0].placesLeft, left);
    assert.equal(openList[0].myStatus ?? 'none', status);
  },
);

Then('the student sees {int} opportunities', function (count: number) {
  assert.equal(openList.length, count);
});
