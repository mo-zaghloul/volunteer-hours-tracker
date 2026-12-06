import type { PrismaClient } from '@prisma/client';
import { ROLES } from '@vht/shared';
import type { Role } from '@vht/shared';
import { ConflictError } from '../errors';

export interface UserRecord {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  universityId?: string | null;
  faculty?: string | null;
}

export type NewUserRecord = Omit<UserRecord, 'id'>;

export interface UserRepository {
  /** Throws ConflictError if the email is already taken. */
  create(data: NewUserRecord): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: number): Promise<UserRecord | null>;
}

interface UserRow {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  role: string;
  universityId?: string | null;
  faculty?: string | null;
}

function toRecord(row: UserRow): UserRecord {
  if (!(ROLES as readonly string[]).includes(row.role)) {
    throw new Error(`Unknown role stored for user ${row.id}: ${row.role}`);
  }
  return { ...row, role: row.role as Role };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: NewUserRecord): Promise<UserRecord> {
    try {
      return toRecord(await this.prisma.user.create({ data }));
    } catch (error) {
      // Two people registering the same email at the same moment: the database has the last word.
      if (isUniqueViolation(error)) throw new ConflictError('Email already registered');
      throw error;
    }
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? toRecord(row) : null;
  }

  async findById(id: number): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }
}
