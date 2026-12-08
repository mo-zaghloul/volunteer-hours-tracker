import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './lib/auth';
import { canOpen, matchPath, parseHash } from './lib/routes';
import { pages } from './pages';
import { Layout } from './ui/Layout';

function useHashLocation() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return parseHash(hash);
}

function Router() {
  const { user } = useAuth();
  const { path, query } = useHashLocation();

  const found = pages
    .map((page) => ({ page, params: matchPath(page.path, path) }))
    .find((m) => m.params !== null);

  let content;
  if (!found) {
    content = (
      <p className="alert">
        Page not found. <a href="#/">Go home</a>
      </p>
    );
  } else if (!canOpen(found.page, user?.role ?? null)) {
    // Signed out: go sign in. Signed in with the wrong role: say so instead of a blank page.
    content = user ? (
      <p className="alert alert-error">This page is not available for your role.</p>
    ) : (
      pages.find((p) => p.path === '/login')!.render({}, query)
    );
  } else if (user && (path === '/login' || path === '/register')) {
    content = (
      <p className="muted">
        You are signed in. <a href="#/">Go home</a>
      </p>
    );
  } else {
    content = found.page.render(found.params ?? {}, query);
  }

  // Signed out on sign-in, register or a protected page: the full-window sign-in layout.
  const bare =
    !user && (path === '/login' || path === '/register' || (!!found && !canOpen(found.page, null)));
  return (
    <Layout currentPath={path} bare={bare}>
      {content}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
