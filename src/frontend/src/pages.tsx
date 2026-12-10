import type { ReactNode } from 'react';
import type { PageInfo } from './lib/routes';
import { FindOpportunitiesPage } from './pages/FindOpportunitiesPage';
import { ReminderSettingsPage } from './pages/ReminderSettingsPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { CertificatePage } from './pages/CertificatePage';
import { VerifyPage } from './pages/VerifyPage';
import { ProfilePage } from './pages/ProfilePage';
import { StudentLookupPage } from './pages/StudentLookupPage';
import { VolunteersPage } from './pages/VolunteersPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { HomePage } from './pages/HomePage';
import { MyApplicationsPage } from './pages/MyApplicationsPage';
import { ApplicantsPage } from './pages/ApplicantsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

export interface Page extends PageInfo {
  /** One line under the card on the home page. */
  hint?: string;
  render: (params: Record<string, string>, query: URLSearchParams) => ReactNode;
}

/**
 * Every page of the app. To add a page: import it and add one entry here.
 * Menu order = order in this list.
 */
export const pages: Page[] = [
  { path: '/login', label: 'Sign in', roles: 'public', render: () => <LoginPage /> },
  { path: '/register', label: 'Register', roles: 'public', render: () => <RegisterPage /> },
  {
    path: '/',
    label: 'Home',
    roles: ['STUDENT', 'NGO', 'COORDINATOR'],
    render: () => <HomePage />,
  },
  {
    path: '/opportunities',
    label: 'My opportunities',
    hint: 'Post an opportunity and see your list',
    roles: ['NGO'],
    render: () => <OpportunitiesPage />,
  },
  {
    path: '/opportunities/:id/applicants',
    label: 'Applicants',
    roles: ['NGO'],
    inMenu: false,
    render: (params) => <ApplicantsPage opportunityId={params.id} />,
  },
  {
    path: '/opportunities/:id',
    label: 'Volunteers',
    roles: ['NGO'],
    inMenu: false,
    render: (params) => <VolunteersPage opportunityId={params.id} />,
  },
  {
    path: '/find',
    label: 'Find opportunities',
    hint: 'Upcoming activities you can apply to',
    roles: ['STUDENT'],
    render: () => <FindOpportunitiesPage />,
  },
  {
    path: '/applications',
    label: 'My applications',
    hint: 'See which applications were accepted',
    roles: ['STUDENT'],
    render: () => <MyApplicationsPage />,
  },
  {
    path: '/profile',
    label: 'My profile',
    hint: 'Your verified hours and history',
    roles: ['STUDENT'],
    render: () => <ProfilePage />,
  },
  {
    path: '/students',
    label: 'Look up a student',
    hint: 'Verified hours of any student by email',
    roles: ['COORDINATOR'],
    render: () => <StudentLookupPage />,
  },
  {
    path: '/certificate',
    label: 'My certificate',
    hint: 'View, print and share your verified hours',
    roles: ['STUDENT'],
    render: () => <CertificatePage />,
  },
  {
    path: '/verify',
    label: 'Check a certificate',
    roles: 'public',
    render: (_params, query) => {
      const code = query.get('code') ?? '';
      return <VerifyPage key={code} initialCode={code} />;
    },
  },
  {
    path: '/leaderboard',
    label: 'Leaderboard',
    hint: 'Verified hours ranking by faculty',
    roles: ['STUDENT', 'COORDINATOR'],
    render: (_params, query) => <LeaderboardPage faculty={query.get('faculty') ?? ''} />,
  },
  {
    path: '/reminders',
    label: 'Reminders',
    hint: 'Choose whether and how early you get reminders',
    roles: ['STUDENT'],
    render: () => <ReminderSettingsPage />,
  },
];
