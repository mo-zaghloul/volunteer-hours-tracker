import express from 'express';
import cors from 'cors';
import { getJwtSecret } from './config';
import { getPrisma } from './db';
import { createAuthGuards } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { lazyHoursRepository } from './repositories/hoursRepository';
import type { HoursRepository } from './repositories/hoursRepository';
import { PrismaUserRepository } from './repositories/userRepository';
import type { UserRepository } from './repositories/userRepository';
import { healthRouter } from './routes/health';
import { createAuthRouter } from './routes/auth';
import { createHoursRouter } from './routes/hours';
import { HoursService } from './services/hoursService';
import { AuthService } from './services/authService';

/** Tests pass fakes here; production uses the defaults. */
export interface AppDependencies {
  userRepository?: UserRepository;
  hoursRepository?: HoursRepository;
  /** Injected clock for time-based rules; defaults to the real time. */
  now?: () => Date;
  jwtSecret?: string;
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
  // Feature routers (opportunities, applications, ...) are registered here, before the error handler.

  app.use(errorHandler);
  return app;
}
