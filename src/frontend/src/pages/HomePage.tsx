import { useAuth } from '../lib/auth';
import type { ProfileDto } from '../lib/profile';
import { menuFor } from '../lib/routes';
import { useLoad } from '../lib/useLoad';
import { pages } from '../pages';
import { Stamp } from '../ui/HistoryTable';

/** Start page after signing in: students see their stamp; everyone sees their pages. */
export function HomePage() {
  const { user } = useAuth();
  if (!user) return null;
  const links = menuFor(pages, user.role).filter((page) => page.path !== '/');

  return (
    <section>
      {user.role === 'STUDENT' ? (
        <StudentWelcome firstName={firstName(user.name)} />
      ) : (
        <h1>Hello, {firstName(user.name)}</h1>
      )}
      <ul className="links">
        {links.map((page) => (
          <li key={page.path}>
            <a href={`#${page.path}`}>
              <strong>{page.label}</strong>
              <span>{page.hint}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

const firstName = (name: string) => name.split(' ')[0];

function StudentWelcome({ firstName }: { firstName: string }) {
  const { api } = useAuth();
  const profile = useLoad(() => api.get<ProfileDto>('/me/profile'), [api]);
  return (
    <div className="summary">
      {profile.data && <Stamp hours={profile.data.verifiedTotalHours} />}
      <div>
        <h1>Hello, {firstName}</h1>
        <p className="muted">Your hours count once the organisation confirms them.</p>
      </div>
    </div>
  );
}
