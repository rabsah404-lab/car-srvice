/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { NotificationDrawer } from './components/common/NotificationDrawer';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { HomePage } from './pages/HomePage';

const ServicesPage = lazy(() =>
  import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const BookingPage = lazy(() =>
  import('./pages/BookingPage').then((m) => ({ default: m.BookingPage }))
);
const VehiclesPage = lazy(() =>
  import('./pages/VehiclesPage').then((m) => ({ default: m.VehiclesPage }))
);
const CustomerDashboard = lazy(() =>
  import('./pages/CustomerDashboard').then((m) => ({ default: m.CustomerDashboard }))
);
const EmployeeDashboard = lazy(() =>
  import('./pages/EmployeeDashboard').then((m) => ({ default: m.EmployeeDashboard }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));

function PageLoader() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6 animate-pulse">
      <div className="h-8 w-64 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="grid sm:grid-cols-3 gap-6">
        <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

function parseLocation() {
  const pathname = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);
  return { pathname, params };
}

function AppShell() {
  const [route, setRoute] = useState(parseLocation);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const navigate = useCallback((target: string) => {
    const url = new URL(target, window.location.origin);
    window.history.pushState({}, '', url.pathname + url.search);
    setRoute({ pathname: url.pathname, params: url.searchParams });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(parseLocation());
    const onQuota = () => setMapsQuotaExceeded(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((s) => !s);
      }
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('gmp-quota-exceeded', onQuota);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const renderPage = () => {
    const p = route.pathname;
    if (p === '/' || p === '') {
      return <HomePage key="home" onNavigate={navigate} />;
    }
    if (p.startsWith('/services')) {
      return (
        <ServicesPage
          key="services"
          onNavigate={navigate}
          initialDetailId={route.params.get('detail')}
        />
      );
    }
    if (p.startsWith('/book')) {
      return (
        <BookingPage
          key="book"
          onNavigate={navigate}
          initialServiceId={route.params.get('serviceId')}
        />
      );
    }
    if (p.startsWith('/vehicles')) {
      return <VehiclesPage key="vehicles" onNavigate={navigate} />;
    }
    if (p.startsWith('/dashboard')) {
      return <CustomerDashboard key="dashboard" onNavigate={navigate} />;
    }
    if (p.startsWith('/employee') || p.startsWith('/mechanic')) {
      return <EmployeeDashboard key="employee" onNavigate={navigate} />;
    }
    if (p.startsWith('/contact')) {
      return <ContactPage key="contact" />;
    }
    if (p.startsWith('/auth')) {
      return <AuthPage key="auth" onNavigate={navigate} />;
    }
    return <HomePage key="fallback" onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#071426] text-slate-900 dark:text-slate-100 transition-colors">
      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-200 px-4 py-2.5 text-xs flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Google Maps preview quota reached. Oman workshop coordinates and Google Maps deep links remain available.
          </span>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Navbar
        currentPath={route.pathname}
        onNavigate={navigate}
        onOpenNotifications={() => setNotifOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <AnimatePresence mode="wait">{renderPage()}</AnimatePresence>
        </Suspense>
      </main>

      <Footer onNavigate={navigate} />

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onNavigate={navigate}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <DataProvider>
              <AppShell />
            </DataProvider>
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
