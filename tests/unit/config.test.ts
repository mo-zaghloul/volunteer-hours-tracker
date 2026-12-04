import { describe, expect, it } from 'vitest';
import { getJwtSecret } from '../../src/backend/config';

describe('getJwtSecret', () => {
  it('uses JWT_SECRET when set', () => {
    expect(getJwtSecret({ JWT_SECRET: 'abc' })).toBe('abc');
  });

  it('falls back to a dev secret outside production', () => {
    expect(getJwtSecret({})).toContain('dev-only');
  });

  it('refuses to start in production without JWT_SECRET', () => {
    expect(() => getJwtSecret({ NODE_ENV: 'production' })).toThrow('JWT_SECRET');
  });
});
