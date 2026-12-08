import request from 'supertest';
import { createApp } from '../../src/backend/app';
import { InMemoryCertificateRepository } from './inMemoryCertificateRepository';
import { InMemoryLeaderboardRepository } from './inMemoryLeaderboardRepository';
import { InMemoryReminderRepository } from './inMemoryReminderRepository';
import { InMemoryUserRepository } from './inMemoryUserRepository';

/** The fixed "now" of the stretch tests: 2026-12-06, 10:00 in Cairo. */
export const NOW = new Date('2026-12-06T08:00:00Z');

/** One app with in-memory storage for every stretch feature. */
export function buildStretchApp() {
  const users = new InMemoryUserRepository();
  const certificates = new InMemoryCertificateRepository(users);
  const leaderboards = new InMemoryLeaderboardRepository(users, certificates);
  const reminders = new InMemoryReminderRepository();
  const app = createApp({
    userRepository: users,
    certificateRepository: certificates,
    leaderboardRepository: leaderboards,
    reminderRepository: reminders,
    jwtSecret: 'test-secret',
    bcryptRounds: 4,
    now: () => NOW,
  });
  return { app, users, certificates, leaderboards, reminders };
}

export type StretchApp = ReturnType<typeof buildStretchApp>['app'];

/** Registers (with optional student details) and logs in. Users get ids 1, 2, 3 ... in order. */
export async function signUp(
  app: StretchApp,
  role: 'STUDENT' | 'NGO' | 'COORDINATOR',
  name: string,
  details: { faculty?: string; universityId?: string } = {},
) {
  const email = `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`;
  const password = 'password123';
  await request(app)
    .post('/api/auth/register')
    .send({ name, email, password, role, ...details });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { token: res.body.token as string, id: res.body.user.id as number };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Adds an hours entry for an activity of the student. */
export function addHours(
  certificates: InMemoryCertificateRepository,
  data: {
    studentId: number;
    opportunityId: number;
    hours: number;
    confirmed?: boolean;
    title?: string;
    date?: string;
  },
) {
  certificates.entries.push({
    studentId: data.studentId,
    opportunityId: data.opportunityId,
    title: data.title ?? `Activity ${data.opportunityId}`,
    organisation: 'Green Cairo',
    date: new Date(`${data.date ?? '2026-11-20'}T06:00:00Z`),
    hours: data.hours,
    confirmedAt: data.confirmed === false ? null : NOW,
  });
}

/** Adds an application of the student to an activity starting at `startsAt` (ISO). */
export function addActivity(
  reminders: InMemoryReminderRepository,
  data: {
    studentId: number;
    opportunityId: number;
    startsAt: string;
    status?: string;
    cancelled?: boolean;
  },
) {
  reminders.applications.push({
    studentId: data.studentId,
    status: data.status ?? 'ACCEPTED',
    opportunityId: data.opportunityId,
    title: `Activity ${data.opportunityId}`,
    startsAt: new Date(data.startsAt),
    location: 'Alexandria corniche',
    cancelledAt: data.cancelled ? NOW : null,
  });
}
