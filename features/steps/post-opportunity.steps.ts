import { Before, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {
  OpportunityService,
  ValidationError,
} from '../../src/backend/services/opportunityService';
import { InMemoryOpportunityRepository } from '../../tests/helpers/inMemoryOpportunityRepository';

let repository: InMemoryOpportunityRepository;
let service: OpportunityService;
let ngoId: number;
let lastError: unknown;
let created: { title: string } | undefined;

Before(function () {
  repository = new InMemoryOpportunityRepository();
  service = new OpportunityService(repository);
  lastError = undefined;
  created = undefined;
});

Given('I am logged in as an NGO', function () {
  ngoId = 7;
});

When(
  'I post an opportunity titled {string} with {int} places on {string}',
  async function (title: string, places: number, date: string) {
    try {
      created = await service.create(ngoId, {
        title,
        description: 'Description for the scenario',
        date,
        places,
      });
    } catch (error) {
      lastError = error;
    }
  },
);

Then('the opportunity is saved', function () {
  assert.equal(lastError, undefined);
  assert.equal(repository.items.length, 1);
});

Then('{string} appears in my opportunities list', async function (title: string) {
  const mine = await service.listOwn(ngoId);
  assert.ok(mine.some((o) => o.title === title));
});

Then('I see the validation error {string}', function (message: string) {
  assert.ok(lastError instanceof ValidationError);
  assert.ok(lastError.issues.some((issue) => issue.message === message));
});

Then('nothing is saved', function () {
  assert.equal(created, undefined);
  assert.equal(repository.items.length, 0);
});