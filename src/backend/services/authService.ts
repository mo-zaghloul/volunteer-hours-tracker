import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { ROLES } from '@vht/shared';
import type { AuthResponse, AuthUser, PublicUser } from '@vht/shared';
import { AuthenticationError, ConflictError, ValidationError } from '../errors';
import type { UserRecord, UserRepository } from '../repositories/userRepository';

const registerSchema = z.object({
  name: z
    .string({ message: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters'),
  email: z
    .string({ message: 'Email is required' })
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .email('Email is not valid'),
  // bcrypt only uses the first 72 bytes, so a longer password would silently be cut.
  password: z
    .string({ message: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
  role: z.enum(ROLES, { message: 'Role must be STUDENT, NGO or COORDINATOR' }),
  // Optional student details used by the stretch features (certificate, faculty leaderboard).
  universityId: z.string().trim().min(1).max(30, 'University ID is too long').optional(),
  faculty: z.string().trim().min(1).max(60, 'Faculty is too long').optional(),
});

const loginSchema = z.object({
  email: z
    .string({ message: 'Email is required' })
    .trim()
    .toLowerCase()
    .min(1, 'Email is required'),
  password: z.string({ message: 'Password is required' }).min(1, 'Password is required'),
});

function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(
      result.error.issues.map((issue) => ({
        field: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export interface AuthServiceOptions {
  users: UserRepository;
  jwtSecret: string;
  /** bcrypt cost. 10 in production; tests pass 4 to stay fast. */
  bcryptRounds?: number;
  tokenTtlSeconds?: number;
}

export class AuthService {
  private readonly users: UserRepository;
  private readonly jwtSecret: string;
  private readonly bcryptRounds: number;
  private readonly tokenTtlSeconds: number;
  /** Compared against when the email is unknown, so "no such user" takes as long as "wrong password". */
  private readonly dummyHash: string;

  constructor(options: AuthServiceOptions) {
    this.users = options.users;
    this.jwtSecret = options.jwtSecret;
    this.bcryptRounds = options.bcryptRounds ?? 10;
    this.tokenTtlSeconds = options.tokenTtlSeconds ?? 8 * 60 * 60;
    this.dummyHash = bcrypt.hashSync('not-a-real-password', this.bcryptRounds);
  }

  async register(input: unknown): Promise<PublicUser> {
    const { name, email, password, role, universityId, faculty } = parse(registerSchema, input);

    if (await this.users.findByEmail(email)) {
      throw new ConflictError('Email already registered');
    }
    const passwordHash = await bcrypt.hash(password, this.bcryptRounds);
    const user = await this.users.create({
      name,
      email,
      passwordHash,
      role,
      // Only students have a university ID and faculty.
      ...(role === 'STUDENT' ? { universityId, faculty } : {}),
    });
    return toPublicUser(user);
  }

  async login(input: unknown): Promise<AuthResponse> {
    const { email, password } = parse(loginSchema, input);

    const user = await this.users.findByEmail(email);
    const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? this.dummyHash);
    if (!user || !passwordMatches) {
      // Same message for "unknown email" and "wrong password" on purpose.
      throw new AuthenticationError('Invalid email or password');
    }

    const token = jwt.sign({ role: user.role }, this.jwtSecret, {
      algorithm: 'HS256',
      subject: String(user.id),
      expiresIn: this.tokenTtlSeconds,
    });
    return { token, user: toPublicUser(user) };
  }

  /** Returns who the token belongs to, or throws AuthenticationError. */
  verifyToken(token: string): AuthUser {
    let payload: string | jwt.JwtPayload;
    try {
      payload = jwt.verify(token, this.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw new AuthenticationError('Invalid or expired token');
    }
    const id = typeof payload === 'string' ? NaN : Number(payload.sub);
    const role = typeof payload === 'string' ? undefined : payload.role;
    if (!Number.isInteger(id) || !(ROLES as readonly unknown[]).includes(role)) {
      throw new AuthenticationError('Invalid or expired token');
    }
    return { id, role: role as AuthUser['role'] };
  }

  async getUser(id: number): Promise<PublicUser> {
    const user = await this.users.findById(id);
    if (!user) throw new AuthenticationError('Account no longer exists');
    return toPublicUser(user);
  }
}
