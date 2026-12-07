import type {
  CertificateRepository,
  CertificateSnapshot,
  CertificateStudent,
  StudentHoursEntry,
} from '../../src/backend/repositories/certificateRepository';
import type { InMemoryUserRepository } from './inMemoryUserRepository';

/** Students come from the (in-memory) user repository, so signing up through the API is enough. */
export class InMemoryCertificateRepository implements CertificateRepository {
  readonly entries: (StudentHoursEntry & { studentId: number })[] = [];
  readonly issued: CertificateSnapshot[] = [];

  constructor(private readonly users: InMemoryUserRepository) {}

  async findStudent(studentId: number): Promise<CertificateStudent | null> {
    const user = this.users.items.find((u) => u.id === studentId);
    if (!user) return null;
    const { id, name, email } = user;
    return {
      id,
      name,
      email,
      universityId: user.universityId ?? null,
      faculty: user.faculty ?? null,
    };
  }

  async findHoursEntries(studentId: number): Promise<StudentHoursEntry[]> {
    return this.entries.filter((e) => e.studentId === studentId);
  }

  async saveCertificate(snapshot: CertificateSnapshot): Promise<CertificateSnapshot> {
    this.issued.push(snapshot);
    return snapshot;
  }

  async findCertificateByCode(code: string): Promise<CertificateSnapshot | null> {
    return this.issued.find((c) => c.code === code) ?? null;
  }
}
