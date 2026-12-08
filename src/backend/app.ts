import express from 'express';
import cors from 'cors';
import { getJwtSecret } from './config';
import { getPrisma } from './db';
import { createAuthGuards } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { PrismaApplicationRepository } from './repositories/applicationRepository';
import type { ApplicationRepository } from './repositories/applicationRepository';
import { PrismaCertificateRepository } from './repositories/certificateRepository';
import type { CertificateRepository } from './repositories/certificateRepository';
import { lazyHoursRepository } from './repositories/hoursRepository';
import type { HoursRepository } from './repositories/hoursRepository';
import { lazy } from './repositories/lazy';
import { PrismaLeaderboardRepository } from './repositories/leaderboardRepository';
import type { LeaderboardRepository } from './repositories/leaderboardRepository';
import { PrismaUserRepository } from './repositories/userRepository';
import type { UserRepository } from './repositories/userRepository';
import { healthRouter } from './routes/health';
import { createAuthRouter } from './routes/auth';
import { createApplicationsRouter } from './routes/applications';
import { createCertificateRouter } from './routes/certificate';
import { createLeaderboardRouter } from './routes/leaderboard';
import { createHoursRouter } from './routes/hours';
import { ApplicationService } from './services/applicationService';
import { CertificateService } from './services/certificateService';
import { HoursService } from './services/hoursService';
import { LeaderboardService } from './services/leaderboardService';
import { AuthService } from './services/authService';

/** Tests pass fakes here; production uses the defaults. */
export interface AppDependencies {
  userRepository?: UserRepository;
  hoursRepository?: HoursRepository;
  certificateRepository?: CertificateRepository;
  applicationRepository?: ApplicationRepository;
  leaderboardRepository?: LeaderboardRepository;
  jwtSecret?: string;
  /** Injected clock for time-based rules (repo guide). */
  now?: () => Date;
  bcryptRounds?: number;
}

export function createApp(deps: AppDependencies = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const authService = new AuthService({
    users: deps.userRepository ?? new PrismaUserRepository(getPrisma()),
    jwtSecret: deps.jwtSecret ?? getJwtSecret(),
    bcryptRounds: deps.bcryptRounds,
  });
  const auth = createAuthGuards(authService);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', createAuthRouter(authService, auth.requireAuth));
  const hoursService = new HoursService(deps.hoursRepository ?? lazyHoursRepository(getPrisma));
  app.use('/api', createHoursRouter(hoursService, auth.requireRole('NGO')));
  const certificates = new CertificateService(
    deps.certificateRepository ?? lazy(() => new PrismaCertificateRepository(getPrisma())),
    deps.now,
  );
  app.use('/api', createCertificateRouter(certificates, auth.requireRole('STUDENT')));
  const leaderboards = new LeaderboardService(
    deps.leaderboardRepository ?? lazy(() => new PrismaLeaderboardRepository(getPrisma())),
  );
  app.use(
    '/api',
    createLeaderboardRouter(
      leaderboards,
      auth.requireRole('STUDENT'),
      auth.requireRole('STUDENT', 'COORDINATOR'),
    ),
  );
  const applications = new ApplicationService(
    deps.applicationRepository ??
      lazy<ApplicationRepository>(() => new PrismaApplicationRepository(getPrisma())),
  );
  app.use(
    '/api',
    createApplicationsRouter(applications, { requireStudent: auth.requireRole('STUDENT') }),
  );
  // Feature routers (opportunities, applications, ...) are registered here, before the error handler.

  app.use(errorHandler);
  return app;
}
