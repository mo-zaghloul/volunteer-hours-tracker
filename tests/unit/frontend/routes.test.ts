import { describe, expect, it } from 'vitest';
import { canOpen, matchPath, menuFor, parseHash } from '../../../src/frontend/src/lib/routes';
import type { PageInfo } from '../../../src/frontend/src/lib/routes';

const pages: PageInfo[] = [
  { path: '/login', label: 'Sign in', roles: 'public' },
  { path: '/', label: 'Home', roles: ['STUDENT', 'NGO', 'COORDINATOR'] },
  { path: '/profile', label: 'My profile', roles: ['STUDENT'] },
  { path: '/opportunities', label: 'My opportunities', roles: ['NGO'] },
  { path: '/opportunities/:id', label: 'Volunteers', roles: ['NGO'], inMenu: false },
];

describe('routes (VHT-51)', () => {
  it.each([
    ['', '/', ''],
    ['#/profile', '/profile', ''],
    ['#/leaderboard?faculty=Business', '/leaderboard', 'faculty=Business'],
    ['#verify', '/verify', ''],
  ])('parses %j', (hash, path, query) => {
    const location = parseHash(hash);
    expect(location.path).toBe(path);
    expect(location.query.toString()).toBe(query);
  });

  it('matches path parameters', () => {
    expect(matchPath('/opportunities/:id', '/opportunities/7')).toEqual({ id: '7' });
    expect(matchPath('/opportunities/:id', '/opportunities')).toBeNull();
    expect(matchPath('/profile', '/profile')).toEqual({});
  });

  it('shows each role only its own menu pages', () => {
    expect(menuFor(pages, 'NGO').map((p) => p.label)).toEqual(['Home', 'My opportunities']);
    expect(menuFor(pages, 'STUDENT').map((p) => p.label)).toEqual(['Home', 'My profile']);
  });

  it('opens public pages for everyone and role pages only for that role', () => {
    expect(canOpen(pages[0], null)).toBe(true);
    expect(canOpen(pages[2], null)).toBe(false);
    expect(canOpen(pages[2], 'NGO')).toBe(false);
    expect(canOpen(pages[2], 'STUDENT')).toBe(true);
  });
});
