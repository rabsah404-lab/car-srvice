import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Bookmark,
  Calendar,
  Car,
  CheckCircle2,
  FileText,
  History,
  Lock,
  Plus,
  RefreshCw,
  Star,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  canCustomerCancelBooking,
  computeAvailableTimeSlots,
  EMPLOYEE_WORKFLOW_STEPS,
} from '../lib/bookingEngine';
import { compressImageToDataUrl } from '../lib/imageUpload';
import {
  formatClosedDaysLabel,
  formatOMR,
  formatOmanDate,
  formatOmanDateTime,
  formatPaymentMethod,
  formatPaymentStatus,
  getTodayOmanIso,
  OMAN_PHONE_PLACEHOLDER,
} from '../lib/oman';
import { profileUpdateSchema, reviewSchema } from '../lib/validation';
import {
  cancelBookingTransaction,
  fetchSlotsForDateAndLocation,
  getBookingStatusHistory,
  rescheduleBookingTransaction,
  submitServiceReview,
  toggleSavedService,
  updateCustomerProfile,
} from '../services/firestoreService';
import { Booking, BookingStatusHistory, SlotReservation } from '../types/autocare';
import { InvoiceModal } from '../components/common/InvoiceModal';
import { AnimatedCounter, PageTransition } from '../components/ui/MotionPrimitives';

type ProfileValues = z.infer<typeof profileUpdateSchema>;
type ReviewValues = z.infer<typeof reviewSchema>;

type TabKey = 'overview' | 'appointments' | 'payments' | 'saved' | 'profile';

export const CustomerDashboard: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { profile, changePassword } = useAuth();
  const {
    bookings,
    vehicles,
    payments,
    services,
    locations,
    mechanics,
    reminders,
    settings,
  } = useData();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [apptFilter, setApptFilter] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('all');
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Modals
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);
  const [historyModal, setHistoryModal] = useState<{
    booking: Booking;
    items: BookingStatusHistory[];
  } | null>(null);

  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedSlots, setReschedSlots] = useState<SlotReservation[]>([]);
  const [reschedTime, setReschedTime] = useState('');
  const [reschedBay, setReschedBay] = useState(1);
  const [loadingResched, setLoadingResched] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileUpdateSchema),
    values: {
      displayName: profile?.displayName || '',
      phone: profile?.phone || '',
      address: profile?.address || '',
      emailNotifications: profile?.emailNotifications ?? true,
    },
  });

  const reviewForm = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const myBookings = useMemo(
    () => (profile ? bookings.filter((b) => b.customerId === profile.uid) : []),
    [bookings, profile]
  );

  const upcomingBookings = useMemo(
    () => myBookings.filter((b) => b.status !== 'Completed' && b.status !== 'Cancelled'),
    [myBookings]
  );

  const completedBookings = useMemo(
    () => myBookings.filter((b) => b.status === 'Completed'),
    [myBookings]
  );

  const filteredBookings = useMemo(() => {
    if (apptFilter === 'upcoming') return upcomingBookings;
    if (apptFilter === 'completed') return completedBookings;
    if (apptFilter === 'cancelled') return myBookings.filter((b) => b.status === 'Cancelled');
    return myBookings;
  }, [apptFilter, myBookings, upcomingBookings, completedBookings]);

  const savedServices = useMemo(
    () => services.filter((s) => profile?.savedServiceIds?.includes(s.id)),
    [services, profile?.savedServiceIds]
  );

  const pendingRemindersCount = useMemo(
    () => reminders.filter((r) => !r.completed).length,
    [reminders]
  );

  const reschedLocation = useMemo(
    () => (rescheduleTarget ? locations.find((l) => l.id === rescheduleTarget.locationId) || null : null),
    [rescheduleTarget, locations]
  );

  const isReschedClosed = useMemo(() => {
    if (!reschedLocation || !reschedDate) return false;
    const d = new Date(`${reschedDate}T12:00:00+04:00`);
    return !Number.isNaN(d.getTime()) && Boolean(reschedLocation.closedDays?.includes(d.getUTCDay()));
  }, [reschedLocation, reschedDate]);

  const openHistory = async (booking: Booking) => {
    try {
      const items = await getBookingStatusHistory(booking.id);
      setHistoryModal({ booking, items });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to fetch status history.',
      });
    }
  };

  const openReschedule = async (booking: Booking) => {
    setRescheduleTarget(booking);
    setReschedDate(booking.date);
    setReschedTime('');
    setLoadingResched(true);
    try {
      const list = await fetchSlotsForDateAndLocation(booking.locationId, booking.date);
      setReschedSlots(list);
    } finally {
      setLoadingResched(false);
    }
  };

  const handleReschedDateChange = async (nextDate: string) => {
    setReschedDate(nextDate);
    setReschedTime('');
    if (!rescheduleTarget) return;
    setLoadingResched(true);
    try {
      const list = await fetchSlotsForDateAndLocation(rescheduleTarget.locationId, nextDate);
      setReschedSlots(list);
    } finally {
      setLoadingResched(false);
    }
  };

  const computedReschedSlots = useMemo(() => {
    if (!rescheduleTarget || !reschedDate || !reschedLocation) return [];
    return computeAvailableTimeSlots({
      location: reschedLocation,
      date: reschedDate,
      serviceDurationMins: rescheduleTarget.serviceDurationMins || 60,
      reservations: reschedSlots,
      mechanics,
    });
  }, [rescheduleTarget, reschedDate, reschedLocation, reschedSlots, mechanics]);

  const handleConfirmReschedule = async () => {
    if (!profile || !rescheduleTarget || !reschedTime || isReschedClosed) return;
    setBannerMsg(null);
    try {
      await rescheduleBookingTransaction({
        booking: rescheduleTarget,
        newDate: reschedDate,
        newTimeSlot: reschedTime,
        newBayIndex: reschedBay,
        actor: profile,
      });
      setRescheduleTarget(null);
      setBannerMsg({
        type: 'ok',
        text: `Appointment ${rescheduleTarget.reference} rescheduled to ${formatOmanDate(reschedDate)} at ${reschedTime}.`,
      });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to reschedule appointment.',
      });
    }
  };

  const handleConfirmCancel = async () => {
    if (!profile || !cancelTarget) return;
    const check = canCustomerCancelBooking(
      cancelTarget.date,
      cancelTarget.timeSlot,
      cancelTarget.status,
      settings.cancellationWindowHours
    );
    if (!check.allowed) {
      setBannerMsg({ type: 'err', text: check.reason || 'Cancellation window expired.' });
      setCancelTarget(null);
      return;
    }
    try {
      await cancelBookingTransaction({
        booking: cancelTarget,
        actor: profile,
        reason: cancelReason || 'Cancelled by customer.',
      });
      setCancelTarget(null);
      setCancelReason('');
      setBannerMsg({
        type: 'ok',
        text: `Appointment ${cancelTarget.reference} cancelled and bay lock released.`,
      });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Cancellation failed.',
      });
    }
  };

  const handleReviewSubmit = async (values: ReviewValues) => {
    if (!profile || !reviewTarget) return;
    try {
      await submitServiceReview({
        booking: reviewTarget,
        customer: profile,
        rating: values.rating,
        comment: values.comment,
      });
      setReviewTarget(null);
      reviewForm.reset({ rating: 5, comment: '' });
      setBannerMsg({
        type: 'ok',
        text: 'Thank you! Your verified DreamonX service review has been published.',
      });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit review.',
      });
    }
  };

  const handleSaveProfile = async (values: ProfileValues) => {
    if (!profile) return;
    try {
      await updateCustomerProfile(profile.uid, values);
      setBannerMsg({ type: 'ok', text: 'Profile preferences saved.' });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 360);
      await updateCustomerProfile(profile.uid, {
        displayName: profile.displayName,
        photoUrl: dataUrl,
      });
      setBannerMsg({ type: 'ok', text: 'Profile photo updated.' });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to upload avatar.',
      });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setBannerMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setBannerMsg({ type: 'err', text: 'Passwords do not match.' });
      return;
    }
    try {
      await changePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setBannerMsg({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Please re-authenticate recently to change your password.',
      });
    }
  };

  if (!profile) {
    return (
      <PageTransition className="max-w-3xl mx-auto px-4 py-20 text-center">
        <User className="w-10 h-10 text-[#39C6E8] mx-auto mb-4" />
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          DreamonX Customer Portal
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 mb-6">
          Sign in to manage service appointments, OMR invoices, and registered Oman vehicles.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/auth')}
          className="px-6 py-3 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold"
        >
          Sign In
        </button>
      </PageTransition>
    );
  }

  const nextAppt = upcomingBookings[0] || null;
  const activeStageIdx = nextAppt ? EMPLOYEE_WORKFLOW_STEPS.indexOf(nextAppt.status) : -1;
  const pErrors = profileForm.formState.errors;
  const rErrors = reviewForm.formState.errors;

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 shrink-0 flex items-center justify-center">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={profile.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display text-lg font-bold text-[#39C6E8]">
                {profile.displayName.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Welcome back, {profile.displayName}
            </h1>
            <p className="text-xs font-mono text-slate-500 mt-0.5">
              {profile.email} · {profile.phone || 'DreamonX Oman Customer'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/vehicles')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white hover:border-[#2878FF] whitespace-nowrap shrink-0"
          >
            <Car className="w-4 h-4 text-[#39C6E8]" />
            Garage ({vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/book')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Book Service
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            bannerMsg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
          }`}
        >
          <span className="flex items-center gap-2">
            {bannerMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {bannerMsg.text}
          </span>
          <button type="button" onClick={() => setBannerMsg(null)} className="text-current opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'appointments', label: `Appointments (${myBookings.length})` },
          { id: 'payments', label: `Invoices (${payments.length})` },
          { id: 'saved', label: `Saved Services (${savedServices.length})` },
          { id: 'profile', label: 'Profile & Security' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as TabKey)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#2878FF] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5">
              <p className="text-xs text-slate-500">Upcoming Bookings</p>
              <p className="text-3xl font-bold font-mono text-slate-900 dark:text-white mt-2">
                <AnimatedCounter value={upcomingBookings.length} />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5">
              <p className="text-xs text-slate-500">Completed Services</p>
              <p className="text-3xl font-bold font-mono text-emerald-500 mt-2">
                <AnimatedCounter value={completedBookings.length} />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5">
              <p className="text-xs text-slate-500">Registered Vehicles</p>
              <p className="text-3xl font-bold font-mono text-slate-900 dark:text-white mt-2">
                <AnimatedCounter value={vehicles.length} />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5">
              <p className="text-xs text-slate-500">Active Maintenance Alerts</p>
              <p className="text-3xl font-bold font-mono text-[#39C6E8] mt-2">
                <AnimatedCounter value={pendingRemindersCount} />
              </p>
            </div>
          </div>

          {nextAppt ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#39C6E8]">
                    NEXT APPOINTMENT · {nextAppt.reference}
                  </p>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                    {nextAppt.serviceName} — {nextAppt.vehicleSummary}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {formatOmanDate(nextAppt.date)} at {nextAppt.timeSlot} · {nextAppt.locationName} · Specialist:{' '}
                    {nextAppt.mechanicName}
                  </p>
                </div>
                <span className="text-sm font-mono font-bold text-[#2878FF] dark:text-[#39C6E8]">
                  {nextAppt.status}
                </span>
              </div>

              {/* 7-stage live progress */}
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 pt-2">
                {EMPLOYEE_WORKFLOW_STEPS.map((st, idx) => {
                  const passed = activeStageIdx >= idx;
                  return (
                    <div
                      key={st}
                      className={`p-2 rounded-lg border text-[11px] font-medium ${
                        passed
                          ? 'border-[#2878FF]/60 bg-[#2878FF]/10 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      {st}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-8 text-center">
              <Wrench className="w-8 h-8 text-[#39C6E8] mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                No active workshop appointments
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Reserve a real-time DreamonX bay slot whenever your vehicle is due for care.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="px-5 py-2.5 rounded-lg bg-[#2878FF] text-white text-xs font-semibold"
              >
                Book Service Now
              </button>
            </div>
          )}

          {reminders.filter((r) => !r.completed).length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Upcoming Maintenance Reminders
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('/vehicles')}
                  className="text-xs font-medium text-[#2878FF] hover:underline"
                >
                  Manage in Garage
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {reminders
                  .filter((r) => !r.completed)
                  .slice(0, 4)
                  .map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">{r.title}</p>
                      <p className="font-mono text-slate-500 mt-1">
                        {r.vehicleSummary} {r.dueDate ? `· Due ${formatOmanDate(r.dueDate)}` : ''}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setApptFilter(f)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize ${
                  apptFilter === f
                    ? 'bg-[#2878FF] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-10 text-center text-sm text-slate-500">
              No appointments match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((b) => {
                const canModify = b.status !== 'Completed' && b.status !== 'Cancelled';
                const pStatus = formatPaymentStatus(b.paymentStatus);
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#39C6E8]">{b.reference}</span>
                        <span>·</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {b.status}
                        </span>
                        <span>·</span>
                        <span className="text-slate-500">
                          {formatPaymentMethod(b.paymentMethod)} ·{' '}
                          <span
                            className={`font-semibold ${
                              pStatus.tone === 'emerald'
                                ? 'text-emerald-500'
                                : pStatus.tone === 'rose'
                                ? 'text-rose-500'
                                : 'text-amber-500'
                            }`}
                          >
                            {pStatus.label}
                          </span>
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {b.serviceName}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {b.vehicleSummary} · <Calendar className="w-3.5 h-3.5 inline" />{' '}
                        {formatOmanDate(b.date)} at {b.timeSlot} · {b.locationName}
                      </p>
                      <p className="text-xs text-slate-500">
                        Technician: {b.mechanicName || 'Workshop Assigned'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <span className="text-lg font-bold font-mono text-slate-900 dark:text-white mr-2">
                        {formatOMR(b.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void openHistory(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        <History className="w-3.5 h-3.5" /> Timeline
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceBooking(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        <FileText className="w-3.5 h-3.5" /> Invoice
                      </button>
                      {canModify && (
                        <>
                          <button
                            type="button"
                            onClick={() => void openReschedule(b)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#2878FF] dark:text-[#39C6E8]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => setCancelTarget(b)}
                            className="px-3 py-2 rounded-lg border border-rose-500/30 text-xs font-medium text-rose-500 hover:bg-rose-500/10"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {b.status === 'Completed' && !b.reviewed && (
                        <button
                          type="button"
                          onClick={() => {
                            reviewForm.reset({ rating: 5, comment: '' });
                            setReviewTarget(b);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2878FF] text-white text-xs font-semibold"
                        >
                          <Star className="w-3.5 h-3.5" /> Leave Review
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PAYMENTS & INVOICES */}
      {activeTab === 'payments' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="py-3.5 px-5">Invoice</th>
                <th className="py-3.5 px-5">Booking Ref</th>
                <th className="py-3.5 px-5">Method</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Amount (OMR)</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {payments.map((p) => {
                const matchedBooking = bookings.find((b) => b.id === p.bookingId) || null;
                const st = formatPaymentStatus(p.status);
                return (
                  <tr key={p.id}>
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-900 dark:text-white">
                      {p.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs text-[#39C6E8]">
                      {p.bookingReference || p.bookingId}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300">
                      {formatPaymentMethod(p.method)}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold">
                      <span
                        className={
                          st.tone === 'emerald'
                            ? 'text-emerald-500'
                            : st.tone === 'rose'
                            ? 'text-rose-500'
                            : 'text-amber-500'
                        }
                      >
                        {st.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900 dark:text-white">
                      {formatOMR(p.amount)}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {matchedBooking && (
                        <button
                          type="button"
                          onClick={() => setInvoiceBooking(matchedBooking)}
                          className="text-xs font-semibold text-[#2878FF] hover:underline"
                        >
                          Open Invoice
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                    No payment records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: SAVED SERVICES */}
      {activeTab === 'saved' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedServices.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-10 text-center">
              <Bookmark className="w-8 h-8 text-[#39C6E8] mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No saved services yet
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/services')}
                className="mt-3 text-xs font-semibold text-[#2878FF] hover:underline"
              >
                Browse Service Catalog
              </button>
            </div>
          ) : (
            savedServices.map((svc) => (
              <div
                key={svc.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-mono text-[#39C6E8]">
                    {svc.category} · {svc.durationMins} mins
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    {svc.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{svc.description}</p>
                </div>
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {formatOMR(svc.price)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleSavedService(profile, svc.id)}
                      className="text-xs text-slate-500 hover:text-rose-500"
                    >
                      Remove
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/book?serviceId=${svc.id}`)}
                      className="px-3 py-1.5 rounded-lg bg-[#2878FF] text-white text-xs font-semibold"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 5: PROFILE & SECURITY */}
      {activeTab === 'profile' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={profileForm.handleSubmit(handleSaveProfile)}
            className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 space-y-4"
            noValidate
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Contact &amp; Avatar Preferences
              </h3>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:border-[#2878FF]">
                <Upload className="w-3.5 h-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleAvatarUpload(e)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  {...profileForm.register('displayName')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                />
                {pErrors.displayName && (
                  <p className="text-[11px] text-rose-500 mt-1">{pErrors.displayName.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Oman Phone Number
                </label>
                <input
                  type="tel"
                  placeholder={OMAN_PHONE_PLACEHOLDER}
                  {...profileForm.register('phone')}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                />
                {pErrors.phone && (
                  <p className="text-[11px] text-rose-500 mt-1">{pErrors.phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Address (Muscat / Governorate)
              </label>
              <input
                type="text"
                placeholder="Al Khuwair, Way 3309, Muscat"
                {...profileForm.register('address')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
              />
              {pErrors.address && (
                <p className="text-[11px] text-rose-500 mt-1">{pErrors.address.message}</p>
              )}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                {...profileForm.register('emailNotifications')}
                className="accent-[#2878FF]"
              />
              Receive email booking &amp; status updates
            </label>

            <button
              type="submit"
              disabled={profileForm.formState.isSubmitting}
              className="px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold"
            >
              {profileForm.formState.isSubmitting ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          <form
            onSubmit={handlePasswordChange}
            className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 space-y-4"
          >
            <div className="flex items-center gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <Lock className="w-4 h-4 text-[#39C6E8]" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Security &amp; Password
              </h3>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#2878FF] text-xs font-semibold text-slate-900 dark:text-white"
            >
              Update Password
            </button>
          </form>
        </div>
      )}

      {/* Status Timeline Modal */}
      <AnimatePresence>
        {historyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryModal(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 z-10 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-mono text-[#39C6E8]">
                    {historyModal.booking.reference}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Live Service Timeline
                  </h3>
                </div>
                <button type="button" onClick={() => setHistoryModal(null)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <div className="space-y-3">
                {historyModal.items.map((h) => (
                  <div
                    key={h.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071426]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#2878FF] dark:text-[#39C6E8]">
                        {h.status}
                      </span>
                      <span className="font-mono text-slate-500">
                        {formatOmanDateTime(h.createdAt)}
                      </span>
                    </div>
                    {h.note && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{h.note}</p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">
                      Updated by {h.changedByName || h.changedByRole}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reschedule Modal */}
      <AnimatePresence>
        {rescheduleTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRescheduleTarget(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 z-10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Reschedule {rescheduleTarget.reference}
                </h3>
                <button type="button" onClick={() => setRescheduleTarget(null)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  New Date (Asia/Muscat)
                </label>
                <input
                  type="date"
                  value={reschedDate}
                  min={getTodayOmanIso()}
                  onChange={(e) => void handleReschedDateChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
              {isReschedClosed && reschedLocation && (
                <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs">
                  {reschedLocation.name} is {formatClosedDaysLabel(reschedLocation.closedDays).toLowerCase()}. Please choose another day.
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {loadingResched ? 'Checking live bay slots...' : 'Available Bay Windows'}
                </p>
                <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto">
                  {computedReschedSlots.map((sl) => (
                    <button
                      key={sl.timeSlot}
                      type="button"
                      disabled={!sl.isAvailable}
                      onClick={() => {
                        setReschedTime(sl.timeSlot);
                        setReschedBay(sl.nextFreeBayIndex || 1);
                      }}
                      className={`p-2.5 rounded-lg border text-xs font-mono ${
                        !sl.isAvailable
                          ? 'opacity-40 border-slate-200 dark:border-slate-800'
                          : reschedTime === sl.timeSlot
                          ? 'border-[#2878FF] bg-[#2878FF]/15 text-[#2878FF] dark:text-[#39C6E8]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                      }`}
                    >
                      {sl.timeSlot}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!reschedTime || isReschedClosed}
                  onClick={() => void handleConfirmReschedule()}
                  className="px-4 py-2 rounded-lg bg-[#2878FF] disabled:opacity-40 text-white text-xs font-semibold"
                >
                  Confirm New Slot
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Modal */}
      <AnimatePresence>
        {cancelTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCancelTarget(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 z-10 space-y-4"
            >
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Cancel Appointment {cancelTarget.reference}?
              </h3>
              <p className="text-xs text-slate-500">
                Cancellations are allowed up to {settings.cancellationWindowHours} hours prior to
                appointment time ({formatOmanDate(cancelTarget.date)} {cancelTarget.timeSlot}) and immediately release your reserved bay.
              </p>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Optional cancellation reason..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs text-slate-900 dark:text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                >
                  Keep Appointment
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmCancel()}
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Confirm Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Verified Review Modal */}
      <AnimatePresence>
        {reviewTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReviewTarget(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 z-10"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Rate {reviewTarget.serviceName}
                </h3>
                <button type="button" onClick={() => setReviewTarget(null)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <form onSubmit={reviewForm.handleSubmit(handleReviewSubmit)} className="space-y-4" noValidate>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Star Rating
                  </label>
                  <select
                    {...reviewForm.register('rating', { valueAsNumber: true })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                  >
                    <option value={5}>5 Stars — Exceptional</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Satisfactory</option>
                    <option value={2}>2 Stars — Subpar</option>
                    <option value={1}>1 Star — Needs Improvement</option>
                  </select>
                  {rErrors.rating && (
                    <p className="text-[11px] text-rose-500 mt-1">{rErrors.rating.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Verified Feedback
                  </label>
                  <textarea
                    rows={3}
                    {...reviewForm.register('comment')}
                    placeholder="Share your experience with the DreamonX bay and technician..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                  />
                  {rErrors.comment && (
                    <p className="text-[11px] text-rose-500 mt-1">{rErrors.comment.message}</p>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewTarget(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reviewForm.formState.isSubmitting}
                    className="px-4 py-2 rounded-lg bg-[#2878FF] text-white text-xs font-semibold"
                  >
                    Publish Verified Review
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {invoiceBooking && (
        <InvoiceModal
          booking={invoiceBooking}
          payment={payments.find((p) => p.bookingId === invoiceBooking.id) || null}
          businessName={settings.businessName}
          supportEmail={settings.supportEmail}
          supportPhone={settings.supportPhone}
          onClose={() => setInvoiceBooking(null)}
        />
      )}
    </PageTransition>
  );
};
