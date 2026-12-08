import { describe, expect, it } from 'vitest';
import { normalizeCode, verificationLink } from '../../../src/frontend/src/lib/certificates';

describe('certificate helpers (VHT-55)', () => {
  it('accepts a code typed in any case with spaces around it', () => {
    expect(normalizeCode('  vht-7kq2-mx9p ')).toBe('VHT-7KQ2-MX9P');
  });

  it('builds a public verification link', () => {
    expect(verificationLink('https://vht.example', 'vht-7kq2-mx9p')).toBe(
      'https://vht.example/#/verify?code=VHT-7KQ2-MX9P',
    );
  });
});
