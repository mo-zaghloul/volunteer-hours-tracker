import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'text', 'html'],
      // Logic we test with unit and API tests: backend, shared contract, frontend logic.
      include: ['src/backend/**/*.ts', 'src/shared/**/*.ts', 'src/frontend/src/lib/**/*.ts'],
      exclude: [
        // Start-up and wiring only, exercised by running the app, not by unit tests.
        'src/backend/server.ts',
        'src/backend/db.ts',
        'src/backend/prisma/**',
        // Prisma implementations only translate to SQL; the services are tested
        // against in-memory repositories with the same interface (see decisions.md).
        'src/backend/repositories/**',
      ],
      // The course asks for 80% or more; CI fails below this.
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
