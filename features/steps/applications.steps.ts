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

Before(function () {
  ({ app, applications } = buildApplicationsApp());
  users = new Map();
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

When('the student {string} sends an application', async function (name: string) {
  const student = await ensureUser('STUDENT', name);
  response = await request(app)
    .post(`/api/opportunities/${OPPORTUNITY_ID}/applications`)
    .set(bearer(student.token));
});

Then(
  'the application request is answered with {int} and {string}',
  function (status: number, expected: string) {
    assert.equal(response.status, status);
    assert.equal(response.body.status ?? response.body.message, expected);
  },
);
