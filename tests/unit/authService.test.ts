import { beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../src/backend/services/authService';
import { AuthenticationError, ConflictError, ValidationError } from '../../src/backend/errors';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';

const SECRET = 'test-secret';
const validInput = {
  name: 'Sara Ahmed',
  email: 'sara@example.com',
  password: 'password123',
  role: 'STUDENT',
};

describe('AuthService', () => {
  let users: InMemoryUserRepository;
  let auth: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    auth = new AuthService({ users, jwtSecret: SECRET, bcryptRounds: 4 });
  });

  describe('register', () => {
    it('creates the account with a hashed password and never returns the hash', async () => {
      const user = await auth.register(validInput);

      expect(user).toEqual({
        id: 1,
        name: 'Sara Ahmed',
        email: 'sara@example.com',
        role: 'STUDENT',
      });
      expect(users.items[0]?.passwordHash).not.toBe('password123');
      expect(users.items[0]?.passwordHash).toMatch(/^\$2[aby]\$/);
    });

    it('stores the optional university ID and faculty of a student (stretch)', async () => {
      await auth.register({ ...validInput, universityId: ' 20210042 ', faculty: 'Engineering' });
      expect(users.items[0]).toMatchObject({ universityId: '20210042', faculty: 'Engineering' });
    });

    it('ignores university ID and faculty for an NGO', async () => {
      await auth.register({ ...validInput, role: 'NGO', faculty: 'Engineering' });
      expect(users.items[0]?.faculty).toBeUndefined();
    });

    it('normalises the email (trim + lower case)', async () => {
      await auth.register({ ...validInput, email: '  Sara@Example.COM ' });
      expect(users.items[0]?.email).toBe('sara@example.com');
    });

    it('rejects an email that is already registered, ignoring case', async () => {
      await auth.register(validInput);
      await expect(auth.register({ ...validInput, email: 'SARA@example.com' })).rejects.toEqual(
        new ConflictError('Email already registered'),
      );
      expect(users.items).toHaveLength(1);
    });

    describe('validation: nothing is saved and the reason is reported', () => {
      const rejects = async (input: unknown, message: string) => {
        const error = await auth.register(input).catch((e: unknown) => e);
        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).issues.map((i) => i.message)).toContain(message);
        expect(users.items).toHaveLength(0);
      };

      it('rejects an invalid role', () =>
        rejects({ ...validInput, role: 'ADMIN' }, 'Role must be STUDENT, NGO or COORDINATOR'));
      it('rejects a missing role', () => {
        const withoutRole: Partial<typeof validInput> = { ...validInput };
        delete withoutRole.role;
        return rejects(withoutRole, 'Role must be STUDENT, NGO or COORDINATOR');
      });
      it('rejects a malformed email', () =>
        rejects({ ...validInput, email: 'not-an-email' }, 'Email is not valid'));
      it('rejects a short password', () =>
        rejects({ ...validInput, password: 'short' }, 'Password must be at least 8 characters'));
      it('rejects a password longer than 72 characters', () =>
        rejects(
          { ...validInput, password: 'x'.repeat(73) },
          'Password must be at most 72 characters',
        ));
      it('rejects an empty name', () => rejects({ ...validInput, name: '  ' }, 'Name is required'));
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await auth.register(validInput);
    });

    it('returns a token for the right user and role', async () => {
      const { token, user } = await auth.login({
        email: 'sara@example.com',
        password: 'password123',
      });

      expect(user.email).toBe('sara@example.com');
      expect(auth.verifyToken(token)).toEqual({ id: 1, role: 'STUDENT' });
    });

    it('accepts the email in any case', async () => {
      await expect(
        auth.login({ email: 'SARA@example.com', password: 'password123' }),
      ).resolves.toHaveProperty('token');
    });

    it('rejects a wrong password with the generic message', async () => {
      await expect(
        auth.login({ email: 'sara@example.com', password: 'wrong-password' }),
      ).rejects.toEqual(new AuthenticationError('Invalid email or password'));
    });

    it('gives the same message for an unknown email (no account enumeration)', async () => {
      await expect(
        auth.login({ email: 'nobody@example.com', password: 'password123' }),
      ).rejects.toEqual(new AuthenticationError('Invalid email or password'));
    });

    it('treats a missing password as a validation error', async () => {
      await expect(auth.login({ email: 'sara@example.com' })).rejects.toBeInstanceOf(
        ValidationError,
      );
    });
  });

  describe('verifyToken', () => {
    it('rejects garbage', () => {
      expect(() => auth.verifyToken('not.a.token')).toThrow(AuthenticationError);
    });

    it('rejects a token signed with another secret', () => {
      const forged = jwt.sign({ role: 'COORDINATOR' }, 'other-secret', { subject: '1' });
      expect(() => auth.verifyToken(forged)).toThrow(AuthenticationError);
    });

    it('rejects an expired token', () => {
      const expired = jwt.sign({ role: 'STUDENT' }, SECRET, { subject: '1', expiresIn: -10 });
      expect(() => auth.verifyToken(expired)).toThrow(AuthenticationError);
    });

    it('rejects a token with an unknown role', () => {
      const odd = jwt.sign({ role: 'ADMIN' }, SECRET, { subject: '1' });
      expect(() => auth.verifyToken(odd)).toThrow(AuthenticationError);
    });
  });

  describe('getUser', () => {
    it('returns the public profile', async () => {
      await auth.register(validInput);
      await expect(auth.getUser(1)).resolves.toMatchObject({ email: 'sara@example.com' });
    });

    it('rejects when the account no longer exists', async () => {
      await expect(auth.getUser(99)).rejects.toBeInstanceOf(AuthenticationError);
    });
  });
});
