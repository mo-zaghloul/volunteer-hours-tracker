import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../src/backend/app';

let body: { status?: string } = {};

Given('the API is running', function () {
  // createApp() builds the app in memory; nothing to start
});

When('I request the health endpoint', async function () {
  const res = await request(createApp()).get('/api/health');
  body = res.body;
});

Then('the status is {string}', function (expected: string) {
  assert.equal(body.status, expected);
});
