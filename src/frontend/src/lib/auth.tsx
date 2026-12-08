import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthResponse, PublicUser } from '@vht/shared';
import { createApi } from './api';
import type { Api } from './api';
import { clearSession, loadSession, saveSession } from './session';
import type { Session } from './session';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: PublicUser['role'];
  faculty?: string;
  universityId?: string;
}

interface AuthState {
  user: PublicUser | null;
  api: Api;
  signIn: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession(localStorage));

  const signOut = useCallback(() => {
    clearSession(localStorage);
    setSession(null);
    window.location.hash = '/login';
  }, []);

  const api = useMemo(
    () => createApi({ getToken: () => session?.token ?? null, onUnauthorized: signOut }),
    [session, signOut],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await api.post<AuthResponse>('/auth/login', { email, password });
      saveSession(localStorage, result);
      setSession(result);
      window.location.hash = '/';
    },
    [api],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      await api.post<PublicUser>('/auth/register', input);
      await signIn(input.email, input.password);
    },
    [api, signIn],
  );

  const value = useMemo(
    () => ({ user: session?.user ?? null, api, signIn, register, signOut }),
    [session, api, signIn, register, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
