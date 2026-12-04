import { PrismaClient } from '@prisma/client';

let client: PrismaClient | undefined;

/** One shared Prisma client, created on first use. */
export function getPrisma(): PrismaClient {
  client ??= new PrismaClient();
  return client;
}
