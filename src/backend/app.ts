import express from 'express';
import cors from 'cors';
import { getJwtSecret } from './config';
import { getPrisma } from './db';
import { createAuthGuards } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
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
import { createCertificateRouter } from './routes/certificate';
import { createLeaderboardRouter } from './routes/leaderboard';
import { createHoursRouter } from './routes/hours';
import { CertificateService } from './services/certificateService';
import { HoursService } from './services/hoursService';
import { LeaderboardService } from './services/leaderboardService';
import { AuthService } from './services/authService';
import { createPrismaProfileRepository } from './repositories/profileRepository';
import type { ProfileRepository } from './repositories/profileRepository';
import { createProfileService } from './services/profileService';
import { createProfileRouter } from './routes/profile';
import { createOpportunitiesRouter } from './routes/opportunities';
import { OpportunityService } from './services/opportunityService';
import { PrismaOpportunityRepository } from './repositories/opportunityRepository';
import { prisma } from './db';
import { requireRole } from './middleware/auth'; // from the auth stories (VHT-4/5/6)

/** Tests pass fakes here; production uses the defaults. */
export interface AppDependencies {
  userRepository?: UserRepository;
  hoursRepository?: HoursRepository;
  certificateRepository?: CertificateRepository;
  leaderboardRepository?: LeaderboardRepository;
  profileRepository?: ProfileRepository;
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
  const hoursService = new HoursService(
    deps.hoursRepository ?? lazyHoursRepository(getPrisma),
    deps.now,
  );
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

  const profileService = createProfileService(
    deps.profileRepository ?? createPrismaProfileRepository(getPrisma()),
  );
  app.use('/api', createProfileRouter(profileService, auth.requireRole));

  // Feature routers (opportunities, applications, ...) are registered here, before the error handler.

  app.use(errorHandler);
  app.use(
    '/api/opportunities',
    createOpportunitiesRouter(
    new OpportunityService(new PrismaOpportunityRepository(prisma)),
    requireRole('NGO'),
  ),
);
  return app;
}
