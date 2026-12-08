import { beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import type { RequestHandler } from 'express';
import request from 'supertest';
import { createOpportunitiesRouter } from '../../src/backend/routes/opportunities';
import { OpportunityService } from '../../src/backend/services/opportunityService';
import { InMemoryOpportunityRepository } from '../helpers/inMemoryOpportunityRepository';

const validBody = {
  title: 'Beach clean-up',
  description: 'Collect plastic along the shore',
  date: '2026-12-20',
  places: 20,
};

// Fake auth: behaves like the real middleware would for an NGO / a student / no token.
const asNgo =
  (id: number): RequestHandler =>
  (req, _res, next) => {
    Object.assign(req, { user: { id, role: 'NGO' } });
    next();
  };
const denyAll: RequestHandler = (_req, res) => {
  res.status(403).json({ error: 'FORBIDDEN' });
};

function buildApp(guard: RequestHandler, repository = new InMemoryOpportunityRepository()) {
  const app = express();
  app.use(express.json());
  app.use(
    '/api/opportunities',
    createOpportunitiesRouter(new OpportunityService(repository), guard),
  );
  return { app, repository };
}

describe('POST /api/opportunities', () => {
  let repository: InMemoryOpportunityRepository;
  let app: express.Express;

  beforeEach(() => {
    ({ app, repository } = buildApp(asNgo(7)));
  });

  it('creates an opportunity and returns 201', async () => {
    const res = await request(app).post('/api/opportunities').send(validBody);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: 1, ngoId: 7, title: 'Beach clean-up', places: 20 });
    expect(repository.items).toHaveLength(1);
  });

  it('returns 400 with the reasons and saves nothing when the form is invalid', async () => {
    const res = await request(app)
      .post('/api/opportunities')
      .send({ ...validBody, title: '', places: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
    expect(res.body.issues).toEqual(
      expect.arrayContaining([
        { field: 'title', message: 'Title is required' },
        { field: 'places', message: 'Places must be at least 1' },
      ]),
    );
    expect(repository.items).toHaveLength(0);
  });

  it('returns 400 when no JSON body is sent', async () => {
    const res = await request(app).post('/api/opportunities');
    expect(res.status).toBe(400);
  });

  it('is blocked by the auth guard (e.g. a student) and saves nothing', async () => {
    const guarded = buildApp(denyAll);
    const res = await request(guarded.app).post('/api/opportunities').send(validBody);

    expect(res.status).toBe(403);
    expect(guarded.repository.items).toHaveLength(0);
  });
});

describe('GET /api/opportunities/mine', () => {
  it('lists only the logged-in NGO’s opportunities', async () => {
    const repository = new InMemoryOpportunityRepository();
    const ngo7 = buildApp(asNgo(7), repository).app;
    const ngo8 = buildApp(asNgo(8), repository).app;
    await request(ngo7).post('/api/opportunities').send(validBody);
    await request(ngo8)
      .post('/api/opportunities')
      .send({ ...validBody, title: 'Food drive' });

    const res = await request(ngo7).get('/api/opportunities/mine');

    expect(res.status).toBe(200);
    expect(res.body.map((o: { title: string }) => o.title)).toEqual(['Beach clean-up']);
  });
});
