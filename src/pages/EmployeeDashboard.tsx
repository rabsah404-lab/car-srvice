import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Download,
  History,
  Mail,
  Phone,
  Search,
  Shield,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  ALLOWED_EMPLOYEE_TRANSITIONS,
  EMPLOYEE_WORKFLOW_STEPS,
  exportRowsToCsv,
} from '../lib/bookingEngine';
import {
  formatOMR,
  formatOmanDate,
  formatOmanDateTime,
  formatPaymentMethod,
  formatPaymentStatus,
  getTodayOmanIso,
} from '../lib/oman';
import {
  fetchVehicleByIdForEmployee,
  getBookingStatusHistory,
  markCashBookingPaidByEmployee,
  updateBookingByEmployee,
  updateEmployeeSchedule,
} from '../services/firestoreService';
import { Booking, BookingStatus, BookingStatusHistory, Vehicle } from '../types/autocare';
import { PageTransition } from '../components/ui/MotionPrimitives';

const OMAN_WEEKDAYS = [
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri (Off)' },
];

export const EmployeeDashboard: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { profile } = useAuth();
  const { bookings, mechanics } = useData();

  const [filterMode, setFilterMode] = useState<'active' | 'today' | 'completed' | 'all'>('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [vehicleDetailsById, setVehicleDetailsById] = useState<Record<string, Vehicle>>({});
  const [historyItems, setHistoryItems] = useState<{
    booking: Booking;
    items: BookingStatusHistory[];
  } | null>(null);

  const isAuthorized = profile?.role === 'employee';

  const linkedEmployee = useMemo(
    () => (profile ? mechanics.find((m) => m.uid === profile.uid) || null : null),
    [mechanics, profile]
  );

  const [shiftStart, setShiftStart] = useState(linkedEmployee?.shiftStart || '08:00');
  const [shiftEnd, setShiftEnd] = useState(linkedEmployee?.shiftEnd || '18:00');
  const [workingDays, setWorkingDays] = useState<number[]>(
    linkedEmployee?.workingDays || [0, 1, 2, 3, 4, 6]
  );
  const [savingSchedule, setSavingSchedule] = useState(false);

  useEffect(() => {
    if (linkedEmployee) {
      setShiftStart(linkedEmployee.shiftStart || '08:00');
      setShiftEnd(linkedEmployee.shiftEnd || '18:00');
      setWorkingDays(linkedEmployee.workingDays || [0, 1, 2, 3, 4, 6]);
    }
  }, [linkedEmployee]);

  const todayIso = getTodayOmanIso();

  const assignedBookings = useMemo(() => {
    if (!profile || !isAuthorized) return [];
    return [...bookings].sort((a, b) =>
      `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`)
    );
  }, [bookings, profile, isAuthorized]);

  const stats = useMemo(() => {
    const activeCount = assignedBookings.filter(
      (b) => b.status !== 'Completed' && b.status !== 'Cancelled'
    ).length;
    const todayCount = assignedBookings.filter(
      (b) => b.date === todayIso && b.status !== 'Cancelled'
    ).length;
    const completedCount = assignedBookings.filter((b) => b.status === 'Completed').length;
    const pendingCashCount = assignedBookings.filter(
      (b) =>
        b.paymentMethod === 'cash' &&
        b.paymentStatus === 'pending' &&
        b.status !== 'Cancelled'
    ).length;
    return { activeCount, todayCount, completedCount, pendingCashCount };
  }, [assignedBookings, todayIso]);

  const visibleJobs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return assignedBookings.filter((b) => {
      if (filterMode === 'today' && (b.date !== todayIso || b.status === 'Cancelled')) {
        return false;
      }
      if (filterMode === 'active' && (b.status === 'Completed' || b.status === 'Cancelled')) {
        return false;
      }
      if (filterMode === 'completed' && b.status !== 'Completed') {
        return false;
      }
      if (q) {
        const hay = `${b.reference} ${b.customerName || ''} ${b.vehicleSummary || ''} ${
          b.serviceName || ''
        }`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [assignedBookings, filterMode, searchTerm, todayIso]);

  const handleAdvanceStatus = async (booking: Booking, nextStatus: BookingStatus) => {
    if (!profile) return;
    setFeedback(null);
    setBusyId(booking.id);
    try {
      await updateBookingByEmployee({
        booking,
        actor: profile,
        nextStatus,
        note: noteById[booking.id]?.trim() || undefined,
      });
      setNoteById((prev) => ({ ...prev, [booking.id]: '' }));
      setFeedback({
        type: 'ok',
        text: `${booking.reference} transitioned to ${nextStatus}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update job status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkCashPaid = async (booking: Booking) => {
    if (!profile) return;
    setFeedback(null);
    setBusyId(booking.id);
    try {
      await markCashBookingPaidByEmployee({ booking, actor: profile });
      setFeedback({
        type: 'ok',
        text: `Cash payment (${formatOMR(booking.totalAmount)}) confirmed for ${booking.reference}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to mark cash payment as paid.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSchedule = async (availableOverride?: boolean) => {
    if (!linkedEmployee) return;
    setSavingSchedule(true);
    setFeedback(null);
    try {
      await updateEmployeeSchedule(linkedEmployee, {
        available: availableOverride ?? linkedEmployee.available,
        shiftStart,
        shiftEnd,
        workingDays,
      });
      setFeedback({
        type: 'ok',
        text: 'Daily shift schedule and availability updated.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update schedule.',
      });
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleInspectVehicle = async (vehicleId: string) => {
    if (vehicleDetailsById[vehicleId]) return;
    const veh = await fetchVehicleByIdForEmployee(vehicleId);
    if (veh) {
      setVehicleDetailsById((prev) => ({ ...prev, [vehicleId]: veh }));
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      `dreamonx-work-history-${todayIso}.csv`,
      [
        'Reference',
        'Date',
        'TimeSlot',
        'Service',
        'Vehicle',
        'Customer',
        'Phone',
        'Location',
        'Status',
        'PaymentMethod',
        'PaymentStatus',
        'Total_OMR',
      ],
      visibleJobs.map((j) => [
        j.reference,
        j.date,
        j.timeSlot,
        j.serviceName,
        j.vehicleSummary,
        j.customerName,
        j.customerPhone,
        j.locationName,
        j.status,
        j.paymentMethod,
        j.paymentStatus,
        formatOMR(j.totalAmount),
      ])
    );
  };

  if (!profile || !isAuthorized) {
    return (
      <PageTransition className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Shield className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Employee Portal Access Required
        </h1>
        <p className="text-sm text-slate-500 mt-2 mb-6">
          This workbench is restricted to authorized DreamonX Oman employees. Please sign in with your employee credentials.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/auth?portal=employee')}
            className="px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold"
          >
            Employee Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Return Home
          </button>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#39C6E8] uppercase">
            DreamonX Oman · Employee Workbench
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1">
            Service Bay &amp; Daily Schedule
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Signed in as {profile.displayName} ({profile.email})
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={visibleJobs.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white hover:border-[#2878FF] disabled:opacity-40 self-start"
        >
          <Download className="w-4 h-4 text-[#39C6E8]" />
          Export Work History (OMR CSV)
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-4">
          <p className="text-xs text-slate-500">Today&apos;s Assigned Jobs</p>
          <p className="text-2xl font-bold font-mono text-[#2878FF] dark:text-[#39C6E8] mt-1">
            {stats.todayCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-4">
          <p className="text-xs text-slate-500">Active Queue</p>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">
            {stats.activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-4">
          <p className="text-xs text-slate-500">Completed History</p>
          <p className="text-2xl font-bold font-mono text-emerald-500 mt-1">
            {stats.completedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-4">
          <p className="text-xs text-slate-500">Pending Workshop Cash</p>
          <p className="text-2xl font-bold font-mono text-amber-500 mt-1">
            {stats.pendingCashCount}
          </p>
        </div>
      </div>

      {/* Daily Schedule & Shift Manager */}
      {linkedEmployee && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Daily Schedule &amp; Bay Availability — {linkedEmployee.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {linkedEmployee.title} · {linkedEmployee.specialties.join(' · ')}
              </p>
            </div>

            <button
              type="button"
              disabled={savingSchedule}
              onClick={() => void handleSaveSchedule(!linkedEmployee.available)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                linkedEmployee.available
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {linkedEmployee.available ? 'Available for Dispatch' : 'Marked Off-Shift'}
            </button>
          </div>

          <div className="grid md:grid-cols-12 gap-4 items-end pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Shift Start
              </label>
              <input
                type="time"
                value={shiftStart}
                onChange={(e) => setShiftStart(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Shift End
              </label>
              <input
                type="time"
                value={shiftEnd}
                onChange={(e) => setShiftEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div className="md:col-span-6">
              <p className="text-[11px] font-medium text-slate-500 mb-1.5">
                Working Days (Oman Week)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {OMAN_WEEKDAYS.map((day) => {
                  const active = workingDays.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() =>
                        setWorkingDays((prev) =>
                          prev.includes(day.id)
                            ? prev.filter((d) => d !== day.id)
                            : [...prev, day.id]
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border ${
                        active
                          ? 'border-[#2878FF] bg-[#2878FF]/15 text-[#2878FF] dark:text-[#39C6E8]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                disabled={savingSchedule}
                onClick={() => void handleSaveSchedule()}
                className="w-full px-4 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold"
              >
                {savingSchedule ? 'Saving...' : 'Save Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4 opacity-70" />
          </button>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'active', label: `Active Queue (${stats.activeCount})` },
            { id: 'today', label: `Today's Schedule (${stats.todayCount})` },
            { id: 'completed', label: `Completed History (${stats.completedCount})` },
            { id: 'all', label: `All Assigned (${assignedBookings.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as typeof filterMode)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                filterMode === tab.id
                  ? 'bg-[#2878FF] text-white'
                  : 'bg-white dark:bg-[#0D1B2D] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search ref, customer, vehicle..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-xs text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Job Cards */}
      {visibleJobs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-12 text-center">
          <Wrench className="w-8 h-8 text-[#39C6E8] mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No assigned jobs in this view
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Bookings assigned to your employee account appear here in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleJobs.map((job) => {
            const nextSteps = ALLOWED_EMPLOYEE_TRANSITIONS[job.status] || [];
            const currentStageIdx = EMPLOYEE_WORKFLOW_STEPS.indexOf(job.status);
            const pStatus = formatPaymentStatus(job.paymentStatus);
            const canSettleCash =
              job.paymentMethod === 'cash' &&
              job.paymentStatus === 'pending' &&
              job.status !== 'Cancelled';
            const vehDetail = vehicleDetailsById[job.vehicleId];

            return (
              <div
                key={job.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#39C6E8]">{job.reference}</span>
                      <span>·</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {job.status}
                      </span>
                      <span>·</span>
                      <span className="font-mono text-slate-500">
                        <Calendar className="w-3.5 h-3.5 inline mr-1" />
                        {formatOmanDate(job.date)} <Clock className="w-3.5 h-3.5 inline mx-1" />
                        {job.timeSlot} ({job.serviceDurationMins || 60}m)
                      </span>
                      <span>·</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatOMR(job.totalAmount)}
                      </span>
                      <span
                        className={`font-semibold ${
                          pStatus.tone === 'emerald' ? 'text-emerald-500' : 'text-amber-500'
                        }`}
                      >
                        ({formatPaymentMethod(job.paymentMethod)} — {pStatus.label})
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {job.serviceName} — {job.vehicleSummary}
                    </h2>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                      <span>Customer: {job.customerName || 'Client'}</span>
                      {job.customerPhone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-[#39C6E8]" /> {job.customerPhone}
                        </span>
                      )}
                      {job.customerEmail && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-[#39C6E8]" /> {job.customerEmail}
                        </span>
                      )}
                      <span>{job.locationName}</span>
                    </div>

                    {vehDetail && (
                      <div className="text-xs text-slate-500 bg-slate-50 dark:bg-[#071426] p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-wrap gap-4">
                        <span>Plate: {vehDetail.registrationNumber}</span>
                        <span>Type: {vehDetail.vehicleType}</span>
                        <span>Fuel: {vehDetail.fuelType}</span>
                        <span>Transmission: {vehDetail.transmission}</span>
                        <span>Odometer: {vehDetail.mileage.toLocaleString()} km</span>
                      </div>
                    )}

                    {job.notes && (
                      <p className="text-xs text-slate-500 bg-slate-50 dark:bg-[#071426] p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 mt-2">
                        Notes: {job.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    {!vehDetail && job.vehicleId && (
                      <button
                        type="button"
                        onClick={() => void handleInspectVehicle(job.vehicleId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        <Car className="w-3.5 h-3.5 text-[#39C6E8]" /> Vehicle Specs
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        const items = await getBookingStatusHistory(job.id);
                        setHistoryItems({ booking: job, items });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      <History className="w-3.5 h-3.5" /> Status Log
                    </button>
                    {canSettleCash && (
                      <button
                        type="button"
                        disabled={busyId === job.id}
                        onClick={() => void handleMarkCashPaid(job)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold"
                      >
                        <Banknote className="w-3.5 h-3.5" /> Confirm Cash Paid
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="grid grid-cols-2 sm:grid-cols-7 gap-1.5">
                  {EMPLOYEE_WORKFLOW_STEPS.map((stepName, idx) => (
                    <div
                      key={stepName}
                      className={`px-2 py-1.5 rounded text-[11px] font-medium border ${
                        currentStageIdx >= idx
                          ? 'border-[#2878FF]/60 bg-[#2878FF]/10 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      {stepName}
                    </div>
                  ))}
                </div>

                {/* Validated Transition Controls */}
                {nextSteps.length > 0 && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <input
                      type="text"
                      maxLength={500}
                      value={noteById[job.id] || ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [job.id]: e.target.value }))
                      }
                      placeholder="Add inspection findings or service progress note..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs text-slate-900 dark:text-white"
                    />
                    <div className="flex flex-wrap gap-2">
                      {nextSteps.map((nextSt) => (
                        <button
                          key={nextSt}
                          type="button"
                          disabled={busyId === job.id}
                          onClick={() => void handleAdvanceStatus(job, nextSt)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                            nextSt === 'Completed'
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-[#2878FF] hover:bg-[#1E64DB] text-white'
                          }`}
                        >
                          Mark {nextSt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {historyItems && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setHistoryItems(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <div className="relative w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 z-10 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Status Log: {historyItems.booking.reference}
              </h3>
              <button type="button" onClick={() => setHistoryItems(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2.5">
              {historyItems.items.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div className="flex justify-between font-mono">
                    <span className="text-[#39C6E8] font-bold">{item.status}</span>
                    <span className="text-slate-500">{formatOmanDateTime(item.createdAt)}</span>
                  </div>
                  {item.note && (
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{item.note}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
};
