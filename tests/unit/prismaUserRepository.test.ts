import { describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { ConflictError } from '../../src/backend/errors';
import { PrismaUserRepository } from '../../src/backend/repositories/userRepository';

// We cannot hit a real database in unit tests, so a fake Prisma client checks our mapping logic.
const fakePrisma = (user: object) => ({ user }) as unknown as PrismaClient;

const row = { id: 1, email: 'a@b.co', passwordHash: 'h', name: 'A', role: 'NGO' };
const input = { email: 'a@b.co', passwordHash: 'h', name: 'A', role: 'NGO' as const };

describe('PrismaUserRepository', () => {
  it('turns a unique-constraint violation (P2002) into ConflictError', async () => {
    const repo = new PrismaUserRepository(
      fakePrisma({ create: () => Promise.reject({ code: 'P2002' }) }),
    );
    await expect(repo.create(input)).rejects.toBeInstanceOf(ConflictError);
  });

  it('lets other database errors through unchanged', async () => {
    const boom = new Error('db down');
    const repo = new PrismaUserRepository(fakePrisma({ create: () => Promise.reject(boom) }));
    await expect(repo.create(input)).rejects.toBe(boom);
  });

  it('returns null when the user does not exist', async () => {
    const repo = new PrismaUserRepository(fakePrisma({ findUnique: () => Promise.resolve(null) }));
    await expect(repo.findByEmail('x@y.z')).resolves.toBeNull();
  });

  it('refuses a row with an unknown role', async () => {
    const repo = new PrismaUserRepository(
      fakePrisma({ findUnique: () => Promise.resolve({ ...row, role: 'ADMIN' }) }),
    );
    await expect(repo.findById(1)).rejects.toThrow('Unknown role');
  });
});
