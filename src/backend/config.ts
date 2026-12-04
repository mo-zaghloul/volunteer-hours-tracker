const DEV_FALLBACK_SECRET = 'dev-only-secret-do-not-use-in-production';

/** JWT secret from the environment. Only development/test may fall back to a built-in value. */
export function getJwtSecret(env: NodeJS.ProcessEnv = process.env): string {
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return DEV_FALLBACK_SECRET;
}
