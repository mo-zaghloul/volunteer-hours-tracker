import express from 'express';
import cors from 'cors';
import { healthRouter } from './routes/health';
import { createOpportunitiesRouter } from './routes/opportunities';
import { OpportunityService } from './services/opportunityService';
import { PrismaOpportunityRepository } from './repositories/opportunityRepository';
import { prisma } from './db';
import { requireRole } from './middleware/auth'; // from the auth stories (VHT-4/5/6)

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api/health', healthRouter);
  app.use(
    '/api/opportunities',
    createOpportunitiesRouter(
    new OpportunityService(new PrismaOpportunityRepository(prisma)),
    requireRole('NGO'),
  ),
);
  return app;
}
