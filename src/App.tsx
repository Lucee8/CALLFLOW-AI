/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage, type AuthScreenMode } from './modules/auth/AuthPage';
import { DashboardApp } from './modules/dashboard/DashboardApp';
import { LandingPage } from './modules/landing/LandingPage';
import type { DashboardPageId } from './types/dashboard';

const VALID_DASHBOARD_PAGES: DashboardPageId[] = [
  'overview',
  'calls',
  'templates',
  'automations',
  'phone_numbers',
  'contacts',
  'analytics',
  'team',
  'settings',
  'billing',
];

type AppRoute =
  | { view: 'landing' }
  | { view: 'auth'; mode: AuthScreenMode }
  | { view: 'dashboard'; dashboardPage: DashboardPageId };

function parseRouteFromHash(): AppRoute {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === '/login') {
    return { view: 'auth', mode: 'login' };
  }
  if (hash === '/register') {
    return { view: 'auth', mode: 'register' };
  }
  if (hash === '/reset-password') {
    return { view: 'auth', mode: 'reset' };
  }
  if (hash.startsWith('/dashboard')) {
    const segment = hash.replace(/^\/dashboard\/?/, '') as DashboardPageId;
    const matched = VALID_DASHBOARD_PAGES.includes(segment) ? segment : 'overview';
    return { view: 'dashboard', dashboardPage: matched };
  }
  return { view: 'landing' };
}

function AppRouter() {
  const { user } = useAuth();
  const [route, setRoute] = useState<AppRoute>(parseRouteFromHash);

  useEffect(() => {
    function handleHashChange() {
      setRoute(parseRouteFromHash());
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function navigateToDashboard(page: DashboardPageId = 'overview') {
    window.location.hash = `/dashboard/${page}`;
    setRoute({ view: 'dashboard', dashboardPage: page });
    window.scrollTo({ top: 0 });
  }

  function navigateToAuth(mode: AuthScreenMode = 'login') {
    const targetHash =
      mode === 'register'
        ? '/register'
        : mode === 'reset'
          ? '/reset-password'
          : '/login';
    window.location.hash = targetHash;
    setRoute({ view: 'auth', mode });
    window.scrollTo({ top: 0 });
  }

  function navigateToLanding() {
    window.location.hash = '';
    setRoute({ view: 'landing' });
    window.scrollTo({ top: 0 });
  }

  if (route.view === 'dashboard') {
    return (
      <ProtectedRoute
        onBackToLanding={navigateToLanding}
        onAuthenticated={() => navigateToDashboard(route.dashboardPage)}
      >
        <DashboardApp
          activePage={route.dashboardPage}
          onNavigate={(page) => navigateToDashboard(page)}
          onExitDashboard={navigateToLanding}
        />
      </ProtectedRoute>
    );
  }

  if (route.view === 'auth') {
    if (user) {
      return (
        <DashboardApp
          activePage="overview"
          onNavigate={(page) => navigateToDashboard(page)}
          onExitDashboard={navigateToLanding}
        />
      );
    }

    return (
      <AuthPage
        key={route.mode}
        initialMode={route.mode}
        onAuthSuccess={() => navigateToDashboard('overview')}
        onBackToLanding={navigateToLanding}
      />
    );
  }

  return (
    <LandingPage
      onOpenDashboard={() =>
        user ? navigateToDashboard('overview') : navigateToAuth('login')
      }
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
