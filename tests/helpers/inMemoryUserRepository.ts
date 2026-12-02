import { ConflictError } from '../../src/backend/errors';
import type {
  NewUserRecord,
  UserRecord,
  UserRepository,
} from '../../src/backend/repositories/userRepository';

export class InMemoryUserRepository implements UserRepository {
  readonly items: UserRecord[] = [];
  private nextId = 1;

  async create(data: NewUserRecord): Promise<UserRecord> {
    if (this.items.some((u) => u.email === data.email)) {
      throw new ConflictError('Email already registered');
    }
    const record = { id: this.nextId++, ...data };
    this.items.push(record);
    return record;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.items.find((u) => u.email === email) ?? null;
  }

  async findById(id: number): Promise<UserRecord | null> {
    return this.items.find((u) => u.id === id) ?? null;
  }
}
