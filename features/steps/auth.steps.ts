import { Before, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/backend/app';
import { createAuthGuards } from '../../src/backend/middleware/auth';
import { AuthService } from '../../src/backend/services/authService';
import { InMemoryUserRepository } from '../../tests/helpers/inMemoryUserRepository';

const SECRET = 'bdd-secret';
const PASSWORD = 'password123';

interface ApiResponse {
  status: number;
  body: { token?: string; message?: string; issues?: { message: string }[] };
}

let users: InMemoryUserRepository;
let app: express.Express;
let ngoOnlyApp: express.Express;
let response: ApiResponse;

Before(function () {
  users = new InMemoryUserRepository();
  app = createApp({ userRepository: users, jwtSecret: SECRET, bcryptRounds: 4 });

  // A tiny app with one NGO-only route, so we can check the guard end to end.
  const auth = new AuthService({ users, jwtSecret: SECRET, bcryptRounds: 4 });
  ngoOnlyApp = express();
  ngoOnlyApp.get('/ngo-only', createAuthGuards(auth).requireRole('NGO'), (_req, res) => {
    res.json({ ok: true });
  });
});

const register = (name: string, email: string, password: string, role: string) =>
  request(app).post('/api/auth/register').send({ name, email, password, role });

const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password });

Given('{string} is registered as {string}', async function (email: string, role: string) {
  const res = await register('Test User', email, PASSWORD, role);
  assert.equal(res.status, 201);
});

When(
  'I register as {string} with email {string}, password {string} and role {string}',
  async function (name: string, email: string, password: string, role: string) {
    response = await register(name, email, password, role);
  },
);

When(
  'I log in with email {string} and password {string}',
  async function (email: string, password: string) {
    response = await login(email, password);
  },
);

When('I call an NGO-only endpoint without a token', async function () {
  response = await request(ngoOnlyApp).get('/ngo-only');
});

When('I call an NGO-only endpoint as {string}', async function (email: string) {
  const { body } = await login(email, PASSWORD);
  response = await request(ngoOnlyApp)
    .get('/ngo-only')
    .set('Authorization', `Bearer ${body.token}`);
});

Then('the account is created', function () {
  assert.equal(response.status, 201);
  assert.equal(users.items.length, 1);
});

Then('the stored password is hashed', function () {
  const stored = users.items[0]?.passwordHash ?? '';
  assert.notEqual(stored, PASSWORD);
  assert.match(stored, /^\$2[aby]\$/);
});

Then('I see the message {string}', function (message: string) {
  assert.equal(response.body.message, message);
});

Then('registration fails with the validation error {string}', function (message: string) {
  assert.equal(response.status, 400);
  assert.ok(response.body.issues?.some((issue) => issue.message === message));
});

Then('I receive a token', function () {
  assert.equal(response.status, 200);
  assert.equal(typeof response.body.token, 'string');
});

Then('I receive no token', function () {
  assert.equal(response.body.token, undefined);
});

Then('the response status is {int}', function (status: number) {
  assert.equal(response.status, status);
});
