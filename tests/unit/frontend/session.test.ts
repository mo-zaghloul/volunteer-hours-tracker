import { describe, expect, it } from 'vitest';
import { clearSession, loadSession, saveSession } from '../../../src/frontend/src/lib/session';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const session = {
  token: 't1',
  user: { id: 1, name: 'Sara', email: 's@example.com', role: 'STUDENT' as const },
};

describe('session storage (VHT-51)', () => {
  it('saves, loads and clears a session', () => {
    const storage = memoryStorage();
    saveSession(storage, session);
    expect(loadSession(storage)).toEqual(session);
    clearSession(storage);
    expect(loadSession(storage)).toBeNull();
  });

  it.each(['not json', '{"token":1}', '{"token":"t","user":{"role":"ADMIN"}}'])(
    'treats broken saved data %s as signed out',
    (raw) => {
      const storage = memoryStorage();
      storage.setItem('vht.session', raw);
      expect(loadSession(storage)).toBeNull();
    },
  );
});
