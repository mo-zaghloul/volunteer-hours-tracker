import type { Role } from '@vht/shared';

/** The app uses hash URLs (#/profile) so it works from any static host without server rules. */
export interface Location {
  path: string;
  query: URLSearchParams;
}

export function parseHash(hash: string): Location {
  const raw = hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  return { path: path.startsWith('/') ? path : `/${path}`, query: new URLSearchParams(query) };
}

export interface PageInfo {
  /** e.g. '/opportunities/:id' */
  path: string;
  label: string;
  /** 'public' pages open without signing in. */
  roles: readonly Role[] | 'public';
  /** false for pages reached from another page (details), true by default. */
  inMenu?: boolean;
}

/** Matches '/opportunities/:id' against '/opportunities/7' and returns { id: '7' }, else null. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const want = pattern.split('/').filter(Boolean);
  const got = path.split('/').filter(Boolean);
  if (want.length !== got.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(':')) params[want[i].slice(1)] = decodeURIComponent(got[i]);
    else if (want[i] !== got[i]) return null;
  }
  return params;
}

/** The menu of one role: only its own pages, in registry order. */
export function menuFor<T extends PageInfo>(pages: readonly T[], role: Role): T[] {
  return pages.filter((p) => p.inMenu !== false && p.roles !== 'public' && p.roles.includes(role));
}

/** Can this visitor open the page? Public pages: anyone. Others: only the listed roles. */
export function canOpen(page: PageInfo, role: Role | null): boolean {
  if (page.roles === 'public') return true;
  return role !== null && page.roles.includes(role);
}
