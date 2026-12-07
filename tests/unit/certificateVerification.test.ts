import { beforeEach, describe, expect, it } from 'vitest';
import { ConflictError, NotFoundError } from '../../src/backend/errors';
import {
  CertificateService,
  randomCertificateCode,
} from '../../src/backend/services/certificateService';
import { InMemoryCertificateRepository } from '../helpers/inMemoryCertificateRepository';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';
import { addHours, NOW } from '../helpers/stretchTestApp';

describe('Certificate verification code (CERT-3)', () => {
  let repo: InMemoryCertificateRepository;
  let service: CertificateService;

  beforeEach(async () => {
    const users = new InMemoryUserRepository();
    await users.create({
      name: 'Sara Ali',
      email: 's@example.com',
      passwordHash: 'x',
      role: 'STUDENT',
    });
    repo = new InMemoryCertificateRepository(users);
    service = new CertificateService(
      repo,
      () => NOW,
      () => 'VHT-AAAA-BBBB',
    );
  });

  it('issues a certificate with a code and the verified total', async () => {
    addHours(repo, { studentId: 1, opportunityId: 10, hours: 6 });

    await expect(service.issueCertificate(1)).resolves.toEqual({
      code: 'VHT-AAAA-BBBB',
      studentName: 'Sara Ali',
      totalHours: 6,
      issuedOn: '2026-12-06',
    });
  });

  it('verifies a valid code, ignoring case and spaces', async () => {
    addHours(repo, { studentId: 1, opportunityId: 10, hours: 6 });
    await service.issueCertificate(1);

    await expect(service.verifyCertificate(' vht-aaaa-bbbb ')).resolves.toMatchObject({
      studentName: 'Sara Ali',
      totalHours: 6,
    });
  });

  it('shows the hours as they were on the issue date, not today', async () => {
    addHours(repo, { studentId: 1, opportunityId: 10, hours: 6 });
    await service.issueCertificate(1);
    addHours(repo, { studentId: 1, opportunityId: 11, hours: 8 });

    await expect(service.verifyCertificate('VHT-AAAA-BBBB')).resolves.toMatchObject({
      totalHours: 6,
    });
  });

  it('reports "Certificate not found" for an unknown code', async () => {
    await expect(service.verifyCertificate('VHT-NOPE-NOPE')).rejects.toThrow(
      new NotFoundError('Certificate not found'),
    );
  });

  it('refuses to issue a certificate without verified hours', async () => {
    await expect(service.issueCertificate(1)).rejects.toThrow(ConflictError);
  });

  it('generates codes in the VHT-XXXX-XXXX format that differ each time', () => {
    const codes = new Set(Array.from({ length: 50 }, randomCertificateCode));
    expect(codes.size).toBe(50);
    for (const code of codes) expect(code).toMatch(/^VHT-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
});
