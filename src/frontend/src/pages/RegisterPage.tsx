import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Role } from '@vht/shared';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { AuthShell } from '../ui/AuthShell';
import { Field } from '../ui/Field';

export function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT' as Role,
    faculty: '',
    universityId: '',
  });
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { faculty, universityId, ...rest } = form;
    try {
      await register(
        form.role === 'STUDENT'
          ? { ...rest, faculty: faculty || undefined, universityId: universityId || undefined }
          : rest,
      );
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, 'Something went wrong'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <form onSubmit={submit}>
        <h1>Create an account</h1>
        {error && error.issues.length === 0 && <p className="alert alert-error">{error.message}</p>}
        <Field label="I am a">
          <select value={form.role} onChange={(e) => set('role')(e.target.value)}>
            <option value="STUDENT">Student</option>
            <option value="NGO">Organisation (NGO)</option>
            <option value="COORDINATOR">University coordinator</option>
          </select>
        </Field>
        <Field label="Full name" error={error?.fieldError('name')}>
          <input value={form.name} onChange={(e) => set('name')(e.target.value)} required />
        </Field>
        <Field label="Email" error={error?.fieldError('email')}>
          <input
            type="email"
            value={form.email}
            onChange={(e) => set('email')(e.target.value)}
            required
          />
        </Field>
        <Field label="Password" error={error?.fieldError('password')}>
          <input
            type="password"
            value={form.password}
            onChange={(e) => set('password')(e.target.value)}
            autoComplete="new-password"
            required
          />
        </Field>
        {form.role === 'STUDENT' && (
          <div className="row">
            <Field label="Faculty" error={error?.fieldError('faculty')}>
              <input
                value={form.faculty}
                onChange={(e) => set('faculty')(e.target.value)}
                placeholder="Engineering"
              />
            </Field>
            <Field label="University ID" error={error?.fieldError('universityId')}>
              <input
                value={form.universityId}
                onChange={(e) => set('universityId')(e.target.value)}
              />
            </Field>
          </div>
        )}
        <button type="submit" disabled={busy}>
          {busy ? 'Creating…' : 'Create account'}
        </button>
        <p className="form-foot">
          Already registered? <a href="#/login">Sign in</a>
        </p>
      </form>
    </AuthShell>
  );
}
