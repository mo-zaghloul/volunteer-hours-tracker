import type { ReactNode } from 'react';
import { useAuth } from '../lib/auth';
import { menuFor } from '../lib/routes';
import { pages } from '../pages';
import { RemindersBanner } from './RemindersBanner';

const ROLE_LABEL = { STUDENT: 'Student', NGO: 'Organisation', COORDINATOR: 'Coordinator' } as const;

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      ✓
    </span>
  );
}

/** `bare`: sign-in and register pages use the full window, without the top bar. */
export function Layout({
  currentPath,
  bare = false,
  children,
}: {
  currentPath: string;
  bare?: boolean;
  children: ReactNode;
}) {
  const { user, signOut } = useAuth();
  if (bare) return <>{children}</>;

  return (
    <div className="app">
      <header className="topbar no-print">
        <a className="brand" href="#/">
          <BrandMark />
          Volunteer Hours
        </a>
        <nav className="menu" aria-label="Main">
          {user &&
            menuFor(pages, user.role).map((page) => (
              <a
                key={page.path}
                href={`#${page.path}`}
                className={page.path === currentPath ? 'active' : undefined}
                aria-current={page.path === currentPath ? 'page' : undefined}
              >
                {page.label}
              </a>
            ))}
        </nav>
        {user ? (
          <div className="who">
            <span className="who-name">
              {user.name}
              <span className="who-role">{ROLE_LABEL[user.role]}</span>
            </span>
            <button type="button" className="link" onClick={signOut}>
              Sign out
            </button>
          </div>
        ) : (
          <a href="#/login">Sign in</a>
        )}
      </header>
      <main className="content">
        {user?.role === 'STUDENT' && <RemindersBanner />}
        {children}
      </main>
    </div>
  );
}
