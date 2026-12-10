import { createApp } from '../../src/backend/app';
import { InMemoryApplicationRepository } from './inMemoryApplicationRepository';
import { InMemoryUserRepository } from './inMemoryUserRepository';

export { bearer, signUp } from './hoursTestApp';

/** "Now" for the open-opportunities list: 2026-12-06 10:00 in Cairo. */
export const APPLICATIONS_NOW = new Date('2026-12-06T08:00:00Z');

/** The real app (real auth, real routes) with an in-memory application repository. */
export function buildApplicationsApp() {
  const applications = new InMemoryApplicationRepository();
  const app = createApp({
    userRepository: new InMemoryUserRepository(),
    applicationRepository: applications,
    jwtSecret: 'test-secret',
    bcryptRounds: 4,
    now: () => APPLICATIONS_NOW,
  });
  return { app, applications };
}
