import request from 'supertest';
import { createApp } from '../../src/backend/app';
import type {
  HoursEntry,
  VolunteerApplication,
} from '../../src/backend/repositories/hoursRepository';
import { InMemoryHoursRepository } from './inMemoryHoursRepository';
import { InMemoryUserRepository } from './inMemoryUserRepository';

/** The fixed "today" of the hours tests: 2026-12-06, 10:00 in Cairo. */
export const NOW = new Date('2026-12-06T08:00:00Z');
export const YESTERDAY = new Date('2026-12-05T06:00:00Z');
export const TOMORROW = new Date('2026-12-07T06:00:00Z');

export function buildHoursApp() {
  const hours = new InMemoryHoursRepository();
  const app = createApp({
    userRepository: new InMemoryUserRepository(),
    hoursRepository: hours,
    jwtSecret: 'test-secret',
    bcryptRounds: 4,
    now: () => NOW,
  });
  return { app, hours };
}

/** Registers and logs in through the real auth API. Users get ids 1, 2, 3 ... in order. */
export async function signUp(
  app: ReturnType<typeof createApp>,
  role: 'STUDENT' | 'NGO' | 'COORDINATOR',
  name: string,
) {
  const email = `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`;
  const password = 'password123';
  await request(app).post('/api/auth/register').send({ name, email, password, role });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { token: res.body.token as string, id: res.body.user.id as number };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export function addApplication(
  hours: InMemoryHoursRepository,
  data: {
    id: number;
    studentId?: number;
    studentName?: string;
    status?: string;
    opportunityId: number;
    ngoId: number;
    date: Date;
  },
): VolunteerApplication {
  const application: VolunteerApplication = {
    id: data.id,
    studentId: data.studentId ?? 1,
    studentName: data.studentName ?? 'Sara Ali',
    status: data.status ?? 'ACCEPTED',
    opportunity: { id: data.opportunityId, ngoId: data.ngoId, date: data.date },
  };
  if (!hours.opportunities.some((o) => o.id === data.opportunityId)) {
    hours.opportunities.push(application.opportunity);
  }
  hours.applications.push(application);
  return application;
}

export function addEntry(
  hours: InMemoryHoursRepository,
  applicationId: number,
  amount: number,
  confirmed = true,
): HoursEntry {
  const entry: HoursEntry = {
    id: hours.entries.length + 1,
    applicationId,
    date: YESTERDAY,
    hours: amount,
    confirmedAt: confirmed ? NOW : null,
  };
  hours.entries.push(entry);
  return entry;
}
