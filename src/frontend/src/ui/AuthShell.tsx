import type { ReactNode } from 'react';
import { BrandMark } from './Layout';

/** Sign in and register: who the app is for on the left, the form on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-story">
        <div>
          <span className="brand">
            <BrandMark />
            Volunteer Hours
          </span>
          <h1>Every hour you give, on record.</h1>
          <p>
            Organisations confirm the hours. The university sees them. You get a certificate anyone
            can check.
          </p>
        </div>
        <ul className="auth-roles">
          <li>
            <strong>Students</strong>
            Find activities, keep verified hours, print your certificate.
          </li>
          <li>
            <strong>Organisations</strong>
            Post opportunities and confirm who showed up.
          </li>
          <li>
            <strong>Coordinators</strong>
            Look up any student and compare faculties.
          </li>
        </ul>
      </aside>
      <div className="auth-form">{children}</div>
    </div>
  );
}
