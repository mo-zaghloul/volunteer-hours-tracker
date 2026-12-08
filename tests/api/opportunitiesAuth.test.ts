import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/backend/app';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

const opportunity = {
  title: 'Beach clean-up',
  description: 'Collect plastic along the shore',
  date: '2026-12-20',
  places: 20,
};

describe('POST /api/opportunities with real authentication', () => {
  let app: ReturnType<typeof createApp>;

  const tokenFor = async (role: 'STUDENT' | 'NGO') => {
    const email = `${role.toLowerCase()}@example.com`;
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email, password: 'password123', role });
    const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    return res.body.token as string;
  };

  beforeEach(() => {
    app = createApp({
      userRepository: new InMemoryUserRepository(),
      jwtSecret: 'test-secret',
      bcryptRounds: 4,
    });
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/opportunities').send(opportunity);
    expect(res.status).toBe(401);
  });

  it('returns 403 for a student', async () => {
    const res = await request(app)
      .post('/api/opportunities')
      .set('Authorization', `Bearer ${await tokenFor('STUDENT')}`)
      .send(opportunity);
    expect(res.status).toBe(403);
  });
});
