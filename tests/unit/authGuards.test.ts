import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createAuthGuards } from '../../src/backend/middleware/auth';
import type { AuthedRequest } from '../../src/backend/middleware/auth';
import { AuthService } from '../../src/backend/services/authService';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

async function setup() {
  const users = new InMemoryUserRepository();
  const auth = new AuthService({ users, jwtSecret: 'test-secret', bcryptRounds: 4 });
  const guards = createAuthGuards(auth);

  const app = express();
  app.get('/protected', guards.requireAuth, (req, res) => {
    res.json({ user: (req as AuthedRequest).user });
  });
  app.get('/ngo-only', guards.requireRole('NGO'), (_req, res) => {
    res.json({ ok: true });
  });
  app.get('/staff', guards.requireRole('NGO', 'COORDINATOR'), (_req, res) => {
    res.json({ ok: true });
  });

  const tokenFor = async (role: 'STUDENT' | 'NGO' | 'COORDINATOR') => {
    await auth.register({
      name: 'Test User',
      email: `${role.toLowerCase()}@example.com`,
      password: 'password123',
      role,
    });
    const { token } = await auth.login({
      email: `${role.toLowerCase()}@example.com`,
      password: 'password123',
    });
    return token;
  };
  return { app, tokenFor };
}

describe('requireAuth', () => {
  it('returns 401 without a token', async () => {
    const { app } = await setup();
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
  });

  it('returns 401 for a malformed header', async () => {
    const { app } = await setup();
    const res = await request(app).get('/protected').set('Authorization', 'Token abc');
    expect(res.status).toBe(401);
  });

  it('returns 401 for an invalid token', async () => {
    const { app } = await setup();
    const res = await request(app).get('/protected').set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
  });

  it('lets a valid token through and exposes req.user', async () => {
    const { app, tokenFor } = await setup();
    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${await tokenFor('STUDENT')}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 1, role: 'STUDENT' });
  });
});

describe('requireRole', () => {
  it('returns 401 (not 403) when nobody is logged in', async () => {
    const { app } = await setup();
    const res = await request(app).get('/ngo-only');
    expect(res.status).toBe(401);
  });

  it('returns 403 for a student calling an NGO-only endpoint', async () => {
    const { app, tokenFor } = await setup();
    const res = await request(app)
      .get('/ngo-only')
      .set('Authorization', `Bearer ${await tokenFor('STUDENT')}`);
    expect(res.status).toBe(403);
  });

  it('lets the NGO through', async () => {
    const { app, tokenFor } = await setup();
    const res = await request(app)
      .get('/ngo-only')
      .set('Authorization', `Bearer ${await tokenFor('NGO')}`);
    expect(res.status).toBe(200);
  });

  it('accepts any of several allowed roles but still blocks others', async () => {
    const { app, tokenFor } = await setup();
    const coordinator = await request(app)
      .get('/staff')
      .set('Authorization', `Bearer ${await tokenFor('COORDINATOR')}`);
    const student = await request(app)
      .get('/staff')
      .set('Authorization', `Bearer ${await tokenFor('STUDENT')}`);
    expect(coordinator.status).toBe(200);
    expect(student.status).toBe(403);
  });
});
