import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { formatOmanDateTime } from '../../lib/oman';
import {
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/firestoreService';

export const NotificationDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate?: (path: string) => void;
}> = ({ open, onClose, onNavigate }) => {
  const { profile } = useAuth();
  const { notifications } = useData();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Notifications"
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white dark:bg-[#0D1B2D] border-l border-slate-200 dark:border-slate-800 z-50 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Bell className="w-5 h-5 text-[#2878FF]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Notifications
                </h2>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  · {unreadCount} unread
                </span>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead(notifications)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2878FF] hover:text-[#39C6E8] px-2.5 py-1.5 rounded-lg"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close notifications"
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/80">
              {notifications.length === 0 ? (
                <div className="p-10 text-center">
                  <Bell className="w-8 h-8 text-slate-400 mx-auto mb-3 opacity-60" />
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    No notifications yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Booking confirmations, technician updates, and payment alerts appear here.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 transition-colors ${
                      item.read
                        ? 'opacity-75'
                        : 'bg-[#2878FF]/[0.04] dark:bg-[#2878FF]/[0.07]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                          {item.message}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 mt-2">
                          <span>{formatOmanDateTime(item.createdAt)}</span>
                          {!item.read && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#39C6E8] font-medium">Unread</span>
                            </>
                          )}
                        </div>
                      </div>
                      {!item.read && (
                        <button
                          type="button"
                          onClick={() => void markNotificationRead(item.id)}
                          title="Mark as read"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#2878FF] hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {item.bookingId && onNavigate && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(profile?.role === 'employee' ? '/employee' : '/dashboard');
                          onClose();
                        }}
                        className="mt-2 text-xs font-medium text-[#2878FF] hover:underline"
                      >
                        View appointment
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
