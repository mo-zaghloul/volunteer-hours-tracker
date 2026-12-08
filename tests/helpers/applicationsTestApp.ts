import { createApp } from '../../src/backend/app';
import { InMemoryApplicationRepository } from './inMemoryApplicationRepository';
import { InMemoryUserRepository } from './inMemoryUserRepository';

export { bearer, signUp } from './hoursTestApp';

/** The real app (real auth, real routes) with an in-memory application repository. */
export function buildApplicationsApp() {
  const applications = new InMemoryApplicationRepository();
  const app = createApp({
    userRepository: new InMemoryUserRepository(),
    applicationRepository: applications,
    jwtSecret: 'test-secret',
    bcryptRounds: 4,
  });
  return { app, applications };
}
