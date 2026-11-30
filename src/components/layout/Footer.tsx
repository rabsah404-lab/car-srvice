import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';

export const Footer: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const { settings, locations } = useData();
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#071426] text-slate-600 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="space-y-3">
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {settings.businessName || 'DreamonX'}
          </p>
          <p className="text-sm leading-relaxed">
            {settings.tagline ||
              'Precision automotive engineering, desert-ready climate care, and real-time bay booking across Oman.'}
          </p>
          <p className="text-xs font-mono text-slate-500">
            Sultanate of Oman · Currency: OMR (ر.ع.)
          </p>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-[#2878FF] dark:hover:text-[#39C6E8] pt-1"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          </button>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-white mb-3">Platform</p>
          <ul className="space-y-2 text-sm">
            <li>
              <button type="button" onClick={() => onNavigate('/services')} className="hover:text-slate-900 dark:hover:text-white">
                Service Catalog
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/book')} className="hover:text-slate-900 dark:hover:text-white">
                Book an Appointment
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/vehicles')} className="hover:text-slate-900 dark:hover:text-white">
                Vehicle Garage
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/dashboard')} className="hover:text-slate-900 dark:hover:text-white">
                Customer Portal
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/auth?portal=employee')} className="hover:text-slate-900 dark:hover:text-white">
                Employee Sign In
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-white mb-3">Oman Workshops</p>
          <ul className="space-y-2 text-sm">
            {locations.slice(0, 3).map((loc) => (
              <li key={loc.id}>
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="text-left hover:text-slate-900 dark:hover:text-white"
                >
                  {loc.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-white mb-3">Support &amp; Hours</p>
          <p className="text-sm">{settings.businessHoursSummary || 'Sat–Thu 08:00–18:00 (Closed Fridays)'}</p>
          <p className="text-sm font-mono mt-2 text-slate-900 dark:text-slate-200">
            {settings.supportPhone || '+968 2450 8810'}
          </p>
          <p className="text-sm mt-1">{settings.supportEmail || 'concierge@dreamonx.om'}</p>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="mt-3 text-sm font-medium text-[#2878FF] dark:text-[#39C6E8] hover:underline"
          >
            Contact Support
          </button>
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800/80 py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {settings.businessName || 'DreamonX'} Oman. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onNavigate('/services')} className="hover:text-slate-900 dark:hover:text-white">
              Warranty Standards
            </button>
            <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-slate-900 dark:hover:text-white">
              Locations &amp; Privacy
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
