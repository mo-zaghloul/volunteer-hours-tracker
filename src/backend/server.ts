import { createApp } from './app';

// Load the repo-root .env. npm runs workspace scripts from src/backend, so a bare
// process.loadEnvFile() would look in the wrong folder. Real environment variables win.
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
} catch {
  // No .env file: rely on the real environment.
}

const port = Number(process.env.PORT ?? 3000);
createApp().listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
