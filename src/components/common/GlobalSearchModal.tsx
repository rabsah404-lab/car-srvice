import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Car, Search, Wrench, Calendar, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { formatOMR, formatOmanDate } from '../../lib/oman';

export const GlobalSearchModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}> = ({ open, onClose, onNavigate }) => {
  const { profile } = useAuth();
  const { services, mechanics, vehicles, bookings } = useData();
  const [queryText, setQueryText] = useState('');

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const matchedServices = services
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      )
      .slice(0, 5);
    const matchedMechanics = mechanics
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.title.toLowerCase().includes(q) ||
          m.specialties.some((sp) => sp.toLowerCase().includes(q))
      )
      .slice(0, 3);
    const matchedVehicles = vehicles
      .filter(
        (v) =>
          !q ||
          `${v.brand} ${v.model} ${v.registrationNumber}`.toLowerCase().includes(q)
      )
      .slice(0, 3);
    const matchedBookings = bookings
      .filter(
        (b) =>
          !q ||
          b.reference.toLowerCase().includes(q) ||
          (b.serviceName || '').toLowerCase().includes(q)
      )
      .slice(0, 3);

    return { matchedServices, matchedMechanics, matchedVehicles, matchedBookings };
  }, [queryText, services, mechanics, vehicles, bookings]);

  const bookingsTarget = profile?.role === 'employee' ? '/employee' : '/dashboard';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18 }}
            className="relative w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] shadow-2xl overflow-hidden z-10"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search services, technicians, vehicles, or booking reference..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[420px] overflow-y-auto p-4 space-y-5">
              {results.matchedServices.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 px-2">
                    Services
                  </p>
                  <div className="space-y-1">
                    {results.matchedServices.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onNavigate(`/services?detail=${s.id}`);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Wrench className="w-4 h-4 text-[#2878FF]" />
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {s.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {s.category} · {s.durationMins} mins
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-mono text-slate-700 dark:text-slate-300">
                          {formatOMR(s.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedVehicles.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 px-2">
                    Your Vehicles
                  </p>
                  <div className="space-y-1">
                    {results.matchedVehicles.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          onNavigate('/vehicles');
                          onClose();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Car className="w-4 h-4 text-[#39C6E8]" />
                          <span className="text-sm font-medium text-slate-900 dark:text-white">
                            {v.year} {v.brand} {v.model}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-slate-500">
                          {v.registrationNumber}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedBookings.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 px-2">
                    Appointments
                  </p>
                  <div className="space-y-1">
                    {results.matchedBookings.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          onNavigate(bookingsTarget);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Calendar className="w-4 h-4 text-[#2878FF]" />
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {b.serviceName}
                            </p>
                            <p className="text-xs font-mono text-slate-500">
                              {b.reference} · {formatOmanDate(b.date)} {b.timeSlot}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedMechanics.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 px-2">
                    Certified Technicians
                  </p>
                  <div className="space-y-1">
                    {results.matchedMechanics.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onNavigate('/book');
                          onClose();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left transition-colors"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {m.name}
                          </p>
                          <p className="text-xs text-slate-500">{m.title}</p>
                        </div>
                        <span className="text-xs font-mono text-[#39C6E8]">
                          ★ {m.rating?.toFixed(2) || '4.9'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
