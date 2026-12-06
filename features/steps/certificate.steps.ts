import { Before, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import request from 'supertest';
import type { CertificateDto } from '@vht/shared';
import type { InMemoryCertificateRepository } from '../../tests/helpers/inMemoryCertificateRepository';
import { addHours, bearer, buildStretchApp, NOW, signUp } from '../../tests/helpers/stretchTestApp';
import type { StretchApp } from '../../tests/helpers/stretchTestApp';

let app: StretchApp;
let certificates: InMemoryCertificateRepository;
let student: { token: string; id: number };
let certificate: CertificateDto;
let issuedCode: string;
let checked: {
  status: number;
  body: { studentName?: string; totalHours?: number; message?: string };
};

Before({ tags: '@certificate' }, function () {
  ({ app, certificates } = buildStretchApp());
});

Given('a student {string} of faculty {string}', async function (name: string, faculty: string) {
  student = await signUp(app, 'STUDENT', name, { faculty });
});

Given(
  'the student has {float} {word} hours at activity {int}',
  function (hours: number, kind: string, opportunityId: number) {
    addHours(certificates, {
      studentId: student.id,
      opportunityId,
      hours,
      confirmed: kind === 'confirmed',
    });
  },
);

When('the student opens My certificate', async function () {
  const res = await request(app).get('/api/me/certificate').set(bearer(student.token));
  assert.equal(res.status, 200);
  certificate = res.body;
});

Then('the certificate shows a total of {float} hours', function (total: number) {
  assert.equal(certificate.totalHours, total);
});

Then('the certificate lists {int} activities', function (count: number) {
  assert.equal(certificate.activities.length, count);
});

Given('today is {string} in Cairo', function (day: string) {
  // The stretch test app runs on a fixed clock; this step documents (and checks) that day.
  assert.equal(NOW.toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), day);
});

Then('the certificate is issued on {string}', function (day: string) {
  assert.equal(certificate.issuedOn, day);
});

Given('the student issues a certificate', async function () {
  const res = await request(app).post('/api/me/certificates').set(bearer(student.token));
  assert.equal(res.status, 201);
  issuedCode = res.body.code;
});

When('an employer checks the certificate code without signing in', async function () {
  checked = await request(app).get(`/api/certificates/${issuedCode}`);
});

When('an employer checks the code {string} without signing in', async function (code: string) {
  checked = await request(app).get(`/api/certificates/${code}`);
});

Then(
  'the employer sees {string} with {float} verified hours',
  function (name: string, hours: number) {
    assert.equal(checked.status, 200);
    assert.equal(checked.body.studentName, name);
    assert.equal(checked.body.totalHours, hours);
  },
);

Then('the employer sees {string}', function (message: string) {
  assert.equal(checked.status, 404);
  assert.equal(checked.body.message, message);
});
