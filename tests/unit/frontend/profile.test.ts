import { describe, expect, it } from 'vitest';
import { lookupPath } from '../../../src/frontend/src/lib/profile';

describe('lookupPath (VHT-54)', () => {
  it('searches the email the way it was stored (trimmed, lower case, encoded)', () => {
    expect(lookupPath('  Sara.Ali+vol@Example.com ')).toBe(
      '/students/lookup?email=sara.ali%2Bvol%40example.com',
    );
  });
});
