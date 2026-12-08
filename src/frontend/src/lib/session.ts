import type { PublicUser } from '@vht/shared';

export interface Session {
  token: string;
  user: PublicUser;
}

const KEY = 'vht.session';
const ROLES = ['STUDENT', 'NGO', 'COORDINATOR'];

/** Reads the saved session; anything broken or missing counts as signed out. */
export function loadSession(storage: Pick<Storage, 'getItem'>): Session | null {
  try {
    const saved = JSON.parse(storage.getItem(KEY) ?? 'null') as Session | null;
    if (typeof saved?.token !== 'string' || !ROLES.includes(saved.user?.role)) return null;
    return saved;
  } catch {
    return null;
  }
}

export function saveSession(storage: Pick<Storage, 'setItem'>, session: Session): void {
  try {
    storage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Storage can be full or blocked; the user just stays signed in for this tab.
  }
}

export function clearSession(storage: Pick<Storage, 'removeItem'>): void {
  try {
    storage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
