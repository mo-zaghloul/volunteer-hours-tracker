import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { AuthShell } from '../ui/AuthShell';
import { Field } from '../ui/Field';

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <form onSubmit={submit}>
        <h1>Sign in</h1>
        {error && error.issues.length === 0 && <p className="alert alert-error">{error.message}</p>}
        <Field label="Email" error={error?.fieldError('email')}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </Field>
        <Field label="Password" error={error?.fieldError('password')}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <button type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="form-foot">
          New here? <a href="#/register">Create an account</a>
          <br />
          Checking a certificate? <a href="#/verify">Enter its code</a>
        </p>
      </form>
    </AuthShell>
  );
}
