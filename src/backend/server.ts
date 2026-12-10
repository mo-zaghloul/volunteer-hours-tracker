import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app';

// Load the repo-root .env. npm runs workspace scripts from src/backend, so a bare
// process.loadEnvFile() would look in the wrong folder. Real environment variables win.
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
} catch {
  // No .env file: rely on the real environment.
}

const app = createApp();

// Deployment: the API also serves the built web app (npm run build -w @vht/frontend),
// so one service and one URL run everything. In development Vite serves it instead.
const webDir = fileURLToPath(new URL('../frontend/dist', import.meta.url));
if (existsSync(webDir)) app.use(express.static(webDir));

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`Volunteer Hours Tracker listening on http://localhost:${port}`);
});
