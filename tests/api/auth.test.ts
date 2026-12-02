import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/backend/app';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

const body = {
  name: 'Sara Ahmed',
  email: 'sara@example.com',
  password: 'password123',
  role: 'STUDENT',
};

describe('auth API', () => {
  let users: InMemoryUserRepository;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    app = createApp({ userRepository: users, jwtSecret: 'test-secret', bcryptRounds: 4 });
  });

  describe('POST /api/auth/register', () => {
    it('returns 201 with the user and no password data', async () => {
      const res = await request(app).post('/api/auth/register').send(body);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        id: 1,
        name: 'Sara Ahmed',
        email: 'sara@example.com',
        role: 'STUDENT',
      });
      expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    });

    it('returns 409 "Email already registered" for a duplicate', async () => {
      await request(app).post('/api/auth/register').send(body);
      const res = await request(app).post('/api/auth/register').send(body);

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Email already registered');
    });

    it('returns 400 with field messages for an invalid role', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...body, role: 'ADMIN' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('VALIDATION_ERROR');
      expect(res.body.issues).toEqual([
        { field: 'role', message: 'Role must be STUDENT, NGO or COORDINATOR' },
      ]);
    });

    it('returns 400 for a body that is not valid JSON', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{ not json');
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('INVALID_JSON');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(body);
    });

    it('returns a token and the user for correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'sara@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user).toMatchObject({ email: 'sara@example.com', role: 'STUDENT' });
    });

    it('returns 401 "Invalid email or password" and no token for wrong credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'sara@example.com', password: 'wrong-password' });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid email or password');
      expect(res.body.token).toBeUndefined();
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 without a token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('returns the logged-in user', async () => {
      await request(app).post('/api/auth/register').send(body);
      const login = await request(app)
        .post('/api/auth/login')
        .send({ email: 'sara@example.com', password: 'password123' });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${login.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: 1, email: 'sara@example.com', role: 'STUDENT' });
    });
  });
});
