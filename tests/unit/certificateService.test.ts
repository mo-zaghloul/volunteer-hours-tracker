import { beforeEach, describe, expect, it } from 'vitest';
import { NotFoundError } from '../../src/backend/errors';
import { CertificateService } from '../../src/backend/services/certificateService';
import { InMemoryCertificateRepository } from '../helpers/inMemoryCertificateRepository';
import { InMemoryUserRepository } from '../helpers/inMemoryUserRepository';
import { addHours, NOW } from '../helpers/stretchTestApp';

describe('CertificateService.getMyCertificate (CERT-1)', () => {
  let repo: InMemoryCertificateRepository;
  let service: CertificateService;

  beforeEach(async () => {
    const users = new InMemoryUserRepository();
    await users.create({
      name: 'Sara Ali',
      email: 'sara@example.com',
      passwordHash: 'x',
      role: 'STUDENT',
      universityId: '20210042',
      faculty: 'Engineering',
    });
    repo = new InMemoryCertificateRepository(users);
    service = new CertificateService(repo, () => NOW);
  });

  it('lists the student details, the total and every activity with its confirmed hours', async () => {
    addHours(repo, {
      studentId: 1,
      opportunityId: 10,
      hours: 6,
      title: 'Beach clean-up',
      date: '2026-11-02',
    });
    addHours(repo, {
      studentId: 1,
      opportunityId: 11,
      hours: 4,
      title: 'Food bank',
      date: '2026-10-15',
    });

    const certificate = await service.getMyCertificate(1);

    expect(certificate).toMatchObject({
      studentName: 'Sara Ali',
      universityId: '20210042',
      faculty: 'Engineering',
      totalHours: 10,
    });
    expect(certificate.activities).toEqual([
      {
        opportunityId: 11,
        title: 'Food bank',
        organisation: 'Green Cairo',
        date: '2026-10-15',
        hours: 4,
      },
      {
        opportunityId: 10,
        title: 'Beach clean-up',
        organisation: 'Green Cairo',
        date: '2026-11-02',
        hours: 6,
      },
    ]);
  });

  it('counts only confirmed hours and does not list pending ones', async () => {
    addHours(repo, { studentId: 1, opportunityId: 10, hours: 4 });
    addHours(repo, { studentId: 1, opportunityId: 11, hours: 6, confirmed: false });

    const certificate = await service.getMyCertificate(1);

    expect(certificate.totalHours).toBe(4);
    expect(certificate.activities.map((a) => a.opportunityId)).toEqual([10]);
  });

  it('adds up several confirmed entries of the same activity', async () => {
    addHours(repo, { studentId: 1, opportunityId: 10, hours: 2.5 });
    addHours(repo, { studentId: 1, opportunityId: 10, hours: 1.5 });

    const certificate = await service.getMyCertificate(1);

    expect(certificate.activities).toHaveLength(1);
    expect(certificate.activities[0].hours).toBe(4);
  });

  it('returns no activities and a total of 0 when nothing is verified yet', async () => {
    await expect(service.getMyCertificate(1)).resolves.toMatchObject({
      totalHours: 0,
      activities: [],
    });
  });

  it('CERT-2: shows the day it is printed as the issue date (Cairo time)', async () => {
    await expect(service.getMyCertificate(1)).resolves.toMatchObject({ issuedOn: '2026-12-06' });
  });

  it('CERT-2: uses the Cairo day just after midnight, not the UTC day', async () => {
    const late = new CertificateService(repo, () => new Date('2026-12-06T22:30:00Z'));
    await expect(late.getMyCertificate(1)).resolves.toMatchObject({ issuedOn: '2026-12-07' });
  });

  it('throws NotFoundError for an unknown student', async () => {
    await expect(service.getMyCertificate(99)).rejects.toThrow(NotFoundError);
  });
});
