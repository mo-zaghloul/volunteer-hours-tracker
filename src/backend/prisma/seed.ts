/**
 * Demo data in one command: npm run db:seed
 * Fills an empty database with organisations, students in two faculties, a coordinator,
 * past activities with confirmed hours and upcoming ones to apply to. Running it again
 * does nothing, so it is safe on every start (Docker runs it when SEED_DEMO=true).
 * Every demo account uses the password below; they are listed in the README.
 */
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch {
  // No .env file: rely on the real environment.
}

export const DEMO_PASSWORD = 'volunteer2026';
const prisma = new PrismaClient();

/** A moment `days` from today at `hour`:00 Cairo time (UTC+2). */
function cairo(days: number, hour: number): Date {
  const date = new Date();
  date.setUTCHours(hour - 2, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

async function main() {
  if (await prisma.user.findUnique({ where: { email: 'ngo@demo.vht' } })) {
    console.log('Demo data already present, nothing to do.');
    return;
  }
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = (name: string, email: string, role: string, extra: object = {}) =>
    prisma.user.create({ data: { name, email, role, passwordHash, ...extra } });

  const greenCairo = await user('Green Cairo', 'ngo@demo.vht', 'NGO');
  const foodBank = await user('Misr Food Bank', 'foodbank@demo.vht', 'NGO');
  await user('Dr Mona Fawzy', 'coordinator@demo.vht', 'COORDINATOR');
  const student = (name: string, email: string, faculty: string, universityId: string) =>
    user(name, email, 'STUDENT', { faculty, universityId });
  const sara = await student('Sara Ali', 'sara@demo.vht', 'Engineering', '20230001');
  const omar = await student('Omar Khaled', 'omar@demo.vht', 'Engineering', '20230002');
  const aya = await student('Aya Mostafa', 'aya@demo.vht', 'Engineering', '20230003');
  const karim = await student('Karim Ezz', 'karim@demo.vht', 'Business', '20230004');
  const nour = await student('Nour Adel', 'nour@demo.vht', 'Business', '20230005');

  const opportunity = (
    ngoId: number,
    title: string,
    description: string,
    date: Date,
    places: number,
    location: string,
  ) => prisma.opportunity.create({ data: { ngoId, title, description, date, places, location } });

  // Past activities: accepted volunteers with hours the organisation confirmed.
  const beach = await opportunity(
    greenCairo.id,
    'Beach clean-up',
    'Clean the beach at Montaza. Gloves and bags are provided.',
    cairo(-10, 8),
    12,
    'Montaza beach, Alexandria',
  );
  const sorting = await opportunity(
    foodBank.id,
    'Food bank sorting',
    'Sort donated food for 300 families.',
    cairo(-20, 10),
    6,
    'Misr Food Bank warehouse, Nasr City',
  );
  const confirmed: [number, { id: number }, number][] = [
    [beach.id, sara, 6],
    [beach.id, omar, 8],
    [beach.id, aya, 4],
    [beach.id, karim, 5],
    [sorting.id, sara, 5],
    [sorting.id, nour, 7],
    [sorting.id, omar, 3],
  ];
  for (const [opportunityId, volunteer, hours] of confirmed) {
    const day = opportunityId === beach.id ? cairo(-10, 8) : cairo(-20, 10);
    await prisma.application.create({
      data: {
        studentId: volunteer.id,
        opportunityId,
        status: 'ACCEPTED',
        hours: {
          create: { date: day, hours, confirmedAt: new Date(day.getTime() + 10 * 3_600_000) },
        },
      },
    });
  }

  // Tomorrow: Sara is accepted (her reminder shows), Aya is still waiting for a decision.
  const trees = await opportunity(
    greenCairo.id,
    'Tree planting',
    'Plant 200 trees along the Nile corniche.',
    cairo(1, 9),
    10,
    'Maadi corniche, Cairo',
  );
  await prisma.application.create({
    data: { studentId: sara.id, opportunityId: trees.id, status: 'ACCEPTED' },
  });
  await prisma.application.create({ data: { studentId: aya.id, opportunityId: trees.id } });

  // Next weeks: one with places left to apply to live, one already full.
  const reading = await opportunity(
    foodBank.id,
    'Reading with children',
    'Read stories with children aged 6 to 9 at the community library.',
    cairo(7, 12),
    4,
    'Shubra community library',
  );
  await prisma.application.create({
    data: { studentId: nour.id, opportunityId: reading.id, status: 'ACCEPTED' },
  });
  const hospital = await opportunity(
    greenCairo.id,
    'Hospital visit',
    'Spend an afternoon with children at the hospital play room.',
    cairo(14, 15),
    2,
    '57357 Hospital, Cairo',
  );
  for (const volunteer of [omar, karim]) {
    await prisma.application.create({
      data: { studentId: volunteer.id, opportunityId: hospital.id, status: 'ACCEPTED' },
    });
  }

  console.log(`Demo data added. Every demo account uses the password "${DEMO_PASSWORD}".`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
