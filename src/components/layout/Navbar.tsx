import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Car,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';
import { formatUserRoleLabel } from '../../lib/oman';

export const Navbar: React.FC<{
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenNotifications: () => void;
  onOpenSearch: () => void;
}> = ({ currentPath, onNavigate, onOpenNotifications, onOpenSearch }) => {
  const { profile, logout } = useAuth();
  const { notifications } = useData();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Services', path: '/services' },
    { label: 'Book Service', path: '/book' },
    { label: 'How It Works', path: '/#how-it-works' },
    { label: 'Contact', path: '/contact' },
  ];

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    setAccountMenuOpen(false);
    if (path.startsWith('/#')) {
      const targetId = path.slice(2);
      if (currentPath !== '/') {
        onNavigate('/');
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    onNavigate(path);
  };

  const isEmployee = profile?.role === 'employee';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#071426]/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => handleLinkClick('/')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878FF] rounded flex items-center gap-2"
        >
          <span>DreamonX</span>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#2878FF] dark:text-[#39C6E8]">
            OM
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {navLinks.map((item) => {
            const isActive =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.path) && !item.path.includes('#');
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLinkClick(item.path)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white ${
                  isActive ? 'text-[#2878FF] dark:text-[#39C6E8]' : ''
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#2878FF] dark:bg-[#39C6E8] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action / Account Menu */}
        <div className="flex items-center gap-3 shrink-0">
          {!profile ? (
            <div className="hidden sm:flex items-center gap-4">
              <button
                type="button"
                onClick={() => handleLinkClick('/auth')}
                className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-[#2878FF] dark:hover:text-[#39C6E8] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('/book')}
                className="px-4 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Book Service
              </button>
            </div>
          ) : (
            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search platform"
                className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Open notifications"
                className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2878FF] text-white text-[10px] font-mono flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0D1B2D] text-sm font-medium text-slate-900 dark:text-white hover:border-[#2878FF]/60 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="max-w-[120px] truncate">{profile.displayName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-12 w-60 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] shadow-xl py-2 z-50"
                  >
                    <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                        {profile.displayName}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 truncate">
                        {profile.email} · {formatUserRoleLabel(profile.role)}
                      </p>
                    </div>

                    {isEmployee ? (
                      <button
                        type="button"
                        onClick={() => handleLinkClick('/employee')}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left"
                      >
                        <Wrench className="w-4 h-4 text-[#39C6E8]" />
                        Employee Workbench
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleLinkClick('/dashboard')}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left"
                        >
                          <LayoutDashboard className="w-4 h-4 text-[#2878FF]" />
                          Customer Dashboard
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLinkClick('/vehicles')}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left"
                        >
                          <Car className="w-4 h-4 text-[#39C6E8]" />
                          My Vehicles
                        </button>
                      </>
                    )}

                    <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

                    <button
                      type="button"
                      onClick={() => {
                        toggleTheme();
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left"
                    >
                      {theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Moon className="w-4 h-4 text-slate-600" />
                      )}
                      {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        void logout();
                        onNavigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((m) => !m)}
            aria-label="Toggle mobile menu"
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426] overflow-hidden"
          >
            <div className="px-4 py-4 space-y-2">
              {navLinks.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLinkClick(item.path)}
                  className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {item.label}
                </button>
              ))}

              {profile && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  {isEmployee ? (
                    <button
                      type="button"
                      onClick={() => handleLinkClick('/employee')}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-[#2878FF] dark:text-[#39C6E8] hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Wrench className="w-4 h-4" />
                      Employee Workbench
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLinkClick('/dashboard')}
                        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#2878FF]" />
                        Customer Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLinkClick('/vehicles')}
                        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Car className="w-4 h-4 text-[#39C6E8]" />
                        My Vehicles
                      </button>
                    </>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSearch();
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  <Search className="w-3.5 h-3.5" />
                  Search
                </button>
                {!profile ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleLinkClick('/auth')}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLinkClick('/book')}
                      className="px-4 py-2 rounded-lg bg-[#2878FF] text-white text-xs font-medium"
                    >
                      Book Service
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                      onNavigate('/');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/30 text-xs font-medium text-rose-500"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
