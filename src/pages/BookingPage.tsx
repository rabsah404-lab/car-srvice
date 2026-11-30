import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Tag,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  calculateBookingPricing,
  computeAvailableTimeSlots,
  TimeSlotAvailability,
} from '../lib/bookingEngine';
import { auth } from '../lib/firebase';
import {
  formatClosedDaysLabel,
  formatOMR,
  formatOmanDate,
  formatPaymentMethod,
  formatPaymentStatus,
  getNextOmanBusinessIso,
  getTodayOmanIso,
} from '../lib/oman';
import { vehicleSchema } from '../lib/validation';
import {
  createBookingTransaction,
  fetchSlotsForDateAndLocation,
  saveVehicle,
} from '../services/firestoreService';
import { Booking, PaymentRecord, SlotReservation } from '../types/autocare';
import { InvoiceModal } from '../components/common/InvoiceModal';
import { WorkshopMap } from '../components/maps/WorkshopMap';
import { PageTransition, SmartImage } from '../components/ui/MotionPrimitives';

type VehicleFormValues = z.infer<typeof vehicleSchema>;

const STEPS = [
  'Service',
  'Vehicle',
  'Location',
  'Date',
  'Time Slot',
  'Technician',
  'Notes & Promo',
  'Review',
  'Payment',
  'Confirmed',
];

export const BookingPage: React.FC<{
  onNavigate: (path: string) => void;
  initialServiceId?: string | null;
}> = ({ onNavigate, initialServiceId }) => {
  const { profile } = useAuth();
  const {
    services,
    locations,
    mechanics,
    vehicles,
    coupons,
    settings,
    paymentConfig,
    catalogFromDb,
  } = useData();

  const availableServices = useMemo(() => services.filter((s) => s.available), [services]);
  const activeLocations = useMemo(() => locations.filter((l) => l.active), [locations]);

  const [step, setStep] = useState<number>(() => (initialServiceId ? 2 : 1));
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    () => initialServiceId || availableServices[0]?.id || ''
  );
  const [serviceFilter, setServiceFilter] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [showNewVehicleForm, setShowNewVehicleForm] = useState(false);

  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    () => activeLocations[0]?.id || ''
  );
  const [showLocationMap, setShowLocationMap] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(() => getNextOmanBusinessIso());
  const [reservations, setReservations] = useState<SlotReservation[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [selectedBayIndex, setSelectedBayIndex] = useState<number>(1);
  const [selectedMechanicId, setSelectedMechanicId] = useState<string>('auto');

  const [notes, setNotes] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>('');

  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'online'>('cash');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [confirmedResult, setConfirmedResult] = useState<{
    booking: Booking;
    payment: PaymentRecord;
  } | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  const vehicleForm = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      brand: '',
      model: '',
      year: new Date().getFullYear(),
      registrationNumber: '',
      vehicleType: 'Sedan',
      fuelType: 'Petrol',
      transmission: 'Automatic',
      color: '',
      mileage: 24000,
    },
  });

  useEffect(() => {
    if (initialServiceId && services.some((s) => s.id === initialServiceId)) {
      setSelectedServiceId(initialServiceId);
    }
  }, [initialServiceId, services]);

  useEffect(() => {
    if (!selectedVehicleId && vehicles.length > 0) {
      setSelectedVehicleId(vehicles[0].id);
    }
  }, [vehicles, selectedVehicleId]);

  useEffect(() => {
    if (!selectedLocationId && activeLocations.length > 0) {
      setSelectedLocationId(activeLocations[0].id);
    }
  }, [activeLocations, selectedLocationId]);

  useEffect(() => {
    if (!paymentConfig.onlinePaymentsConfigured && paymentMethod === 'online') {
      setPaymentMethod('cash');
    }
  }, [paymentConfig.onlinePaymentsConfigured, paymentMethod]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || availableServices[0],
    [services, availableServices, selectedServiceId]
  );
  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );
  const selectedLocation = useMemo(
    () => activeLocations.find((l) => l.id === selectedLocationId) || activeLocations[0],
    [activeLocations, selectedLocationId]
  );

  const loadLiveSlots = async (locId: string, dateStr: string) => {
    if (!locId || !dateStr) return;
    setLoadingSlots(true);
    try {
      const list = await fetchSlotsForDateAndLocation(locId, dateStr);
      setReservations(list);
    } catch {
      setReservations([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (selectedLocation?.id && selectedDate) {
      void loadLiveSlots(selectedLocation.id, selectedDate);
    }
  }, [selectedLocation?.id, selectedDate]);

  const computedSlots: TimeSlotAvailability[] = useMemo(() => {
    if (!selectedLocation || !selectedService || !selectedDate) return [];
    return computeAvailableTimeSlots({
      location: selectedLocation,
      date: selectedDate,
      serviceDurationMins: selectedService.durationMins,
      reservations,
      mechanics,
    });
  }, [selectedLocation, selectedService, selectedDate, reservations, mechanics]);

  const selectedSlotInfo = useMemo(
    () => computedSlots.find((s) => s.timeSlot === selectedTimeSlot) || null,
    [computedSlots, selectedTimeSlot]
  );

  const availableMechanicsForSlot = useMemo(() => {
    if (selectedSlotInfo) return selectedSlotInfo.availableMechanics;
    return mechanics.filter((m) => m.locationId === selectedLocation?.id && m.available);
  }, [selectedSlotInfo, mechanics, selectedLocation?.id]);

  const chosenMechanic = useMemo(() => {
    if (selectedMechanicId === 'auto' || !settings.allowMechanicSelection) return null;
    return availableMechanicsForSlot.find((m) => m.id === selectedMechanicId) || null;
  }, [selectedMechanicId, availableMechanicsForSlot, settings.allowMechanicSelection]);

  const matchedCoupon = useMemo(
    () =>
      appliedCouponCode
        ? coupons.find((c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()) || null
        : null,
    [coupons, appliedCouponCode]
  );

  const pricing = useMemo(
    () =>
      calculateBookingPricing({
        subtotal: selectedService?.price || 0,
        coupon: matchedCoupon,
      }),
    [selectedService?.price, matchedCoupon]
  );

  const handleAddInlineVehicle = async (values: VehicleFormValues) => {
    if (!profile) {
      onNavigate('/auth');
      return;
    }
    setErrorMsg(null);
    try {
      const created = await saveVehicle(profile.uid, values);
      setSelectedVehicleId(created.id);
      setShowNewVehicleForm(false);
      vehicleForm.reset();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save vehicle.');
    }
  };

  const handleApplyCoupon = (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) {
      setAppliedCouponCode('');
      setErrorMsg(null);
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setErrorMsg(`Promo code "${code}" was not found.`);
      return;
    }
    setErrorMsg(null);
    setCouponInput(found.code);
    setAppliedCouponCode(found.code);
  };

  const handleConfirmBooking = async () => {
    if (!profile) {
      onNavigate('/auth');
      return;
    }
    if (!selectedService || !selectedVehicle || !selectedLocation || !selectedTimeSlot) {
      setErrorMsg('Please complete all required service, vehicle, location, and slot selections.');
      return;
    }

    if (paymentMethod === 'online' && !paymentConfig.onlinePaymentsConfigured) {
      setErrorMsg(
        'Online card checkout requires gateway configuration on the server. Please select Cash / POS at Workshop to reserve your bay.'
      );
      setPaymentMethod('cash');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      let providerIntentId: string | undefined;

      if (paymentMethod === 'online') {
        const token = await auth.currentUser?.getIdToken();
        const intentRes = await fetch('/api/payments/create-intent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token || ''}`,
          },
          body: JSON.stringify({
            bookingId: `pre_${Date.now()}`,
            amountOmr: Math.max(0.5, pricing.totalAmount),
            description: `${selectedService.name} — ${selectedVehicle.brand} ${selectedVehicle.model}`,
          }),
        });
        const intentData = (await intentRes.json()) as {
          paymentIntentId?: string;
          error?: string;
        };
        if (!intentRes.ok || !intentData.paymentIntentId) {
          throw new Error(intentData.error || 'Unable to initialize online payment intent.');
        }
        providerIntentId = intentData.paymentIntentId;
      }

      const result = await createBookingTransaction({
        customer: profile,
        vehicle: selectedVehicle,
        service: selectedService,
        location: selectedLocation,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        bayIndex: selectedBayIndex,
        mechanic: chosenMechanic,
        notes,
        paymentMethod,
        paymentStatus: 'pending',
        providerIntentId,
        subtotal: pricing.subtotal,
        discountAmount: pricing.couponDiscount,
        couponCode: pricing.couponDiscount > 0 ? matchedCoupon?.code : undefined,
        totalAmount: pricing.totalAmount,
      });

      setConfirmedResult(result);
      setStep(10);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete booking.';
      if (msg.includes('SLOT_CONFLICT')) {
        setErrorMsg(
          'That service bay was just booked by another driver. Live bay slots have been refreshed—please pick another open window.'
        );
        if (selectedLocation?.id && selectedDate) {
          await loadLiveSlots(selectedLocation.id, selectedDate);
        }
        setSelectedTimeSlot('');
        setStep(5);
      } else if (msg.includes('permission-denied') && !catalogFromDb) {
        setErrorMsg(
          'Service catalog records are awaiting initial provisioning. Please contact DreamonX Oman support.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedDateDayOfWeek = useMemo(() => {
    if (!selectedDate) return -1;
    const d = new Date(`${selectedDate}T12:00:00+04:00`);
    return Number.isNaN(d.getTime()) ? -1 : d.getUTCDay();
  }, [selectedDate]);

  const isSelectedDateClosed = Boolean(
    selectedLocation?.closedDays?.includes(selectedDateDayOfWeek)
  );

  const canProceedFromStep = (): boolean => {
    if (step === 1) return Boolean(selectedService);
    if (step === 2) return Boolean(profile && selectedVehicle);
    if (step === 3) return Boolean(selectedLocation);
    if (step === 4) return Boolean(selectedDate && !isSelectedDateClosed);
    if (step === 5) return Boolean(selectedTimeSlot && selectedSlotInfo?.isAvailable);
    return true;
  };

  const vErrors = vehicleForm.formState.errors;

  return (
    <PageTransition className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-mono uppercase tracking-wider text-[#2878FF] dark:text-[#39C6E8] mb-1">
          DreamonX Oman · Real-Time Bay Scheduling
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
          Book Your Service Appointment
        </h1>
      </div>

      {/* Animated 10-Step Progress Bar */}
      <div className="mb-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-4 sm:p-5">
        <div className="flex items-center justify-between text-xs mb-3">
          <span className="font-semibold text-slate-900 dark:text-white">
            Step {step} of {STEPS.length}: {STEPS[step - 1]}
          </span>
          <span className="font-mono text-slate-500">
            {Math.round((step / STEPS.length) * 100)}% Complete
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-4">
          <motion.div
            className="h-full bg-gradient-to-r from-[#2878FF] to-[#39C6E8]"
            initial={false}
            animate={{ width: `${(step / STEPS.length) * 100}%` }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
        <div className="grid grid-cols-5 lg:grid-cols-10 gap-1.5">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const isCurrent = step === num;
            const isDone = step > num || step === 10;
            const clickable = num < step && step < 10;
            return (
              <button
                key={label}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setStep(num)}
                className={`text-left px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors truncate ${
                  isCurrent
                    ? 'bg-[#2878FF] text-white'
                    : isDone
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <span className="font-mono mr-1">{num}.</span>
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Wizard Panel */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 sm:p-8">
          {/* STEP 1: SERVICE */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    1. Select a Service Discipline
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Bay duration and live Oman workshop availability adapt automatically.
                  </p>
                </div>
                <input
                  type="text"
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                  placeholder="Filter services..."
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4 max-h-[520px] overflow-y-auto pr-1">
                {availableServices
                  .filter(
                    (s) =>
                      !serviceFilter.trim() ||
                      s.name.toLowerCase().includes(serviceFilter.toLowerCase()) ||
                      s.category.toLowerCase().includes(serviceFilter.toLowerCase())
                  )
                  .map((svc) => {
                    const active = svc.id === selectedService?.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => setSelectedServiceId(svc.id)}
                        className={`text-left rounded-xl border p-4 transition-all flex gap-3.5 items-start ${
                          active
                            ? 'border-[#2878FF] bg-[#2878FF]/10'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-900">
                          <SmartImage
                            src={svc.imageUrl}
                            alt={svc.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-mono text-[#2878FF] dark:text-[#39C6E8]">
                            {svc.category} · {svc.durationMins}m
                          </p>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                            {svc.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                            {svc.description}
                          </p>
                          <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-2">
                            {formatOMR(svc.price)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* STEP 2: VEHICLE */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    2. Select or Register Vehicle
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Assign the vehicle entering the DreamonX bay for permanent service tracking.
                  </p>
                </div>
                {profile && (
                  <button
                    type="button"
                    onClick={() => setShowNewVehicleForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-white hover:border-[#2878FF]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {showNewVehicleForm ? 'Cancel New Vehicle' : 'Register New Vehicle'}
                  </button>
                )}
              </div>

              {!profile ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071426] p-8 text-center">
                  <Car className="w-8 h-8 text-[#39C6E8] mx-auto mb-3" />
                  <p className="text-base font-semibold text-slate-900 dark:text-white">
                    Sign In Required to Attach a Vehicle
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                    Your vehicle garage, bay locks, and OMR invoices are securely tied to your
                    DreamonX customer account.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/auth')}
                    className="mt-5 px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold"
                  >
                    Sign In or Create Account
                  </button>
                </div>
              ) : (
                <>
                  {showNewVehicleForm || vehicles.length === 0 ? (
                    <form
                      onSubmit={vehicleForm.handleSubmit(handleAddInlineVehicle)}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071426] p-5 space-y-4"
                      noValidate
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Register Vehicle
                      </p>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                            Brand
                          </label>
                          <input
                            type="text"
                            {...vehicleForm.register('brand')}
                            placeholder="Toyota / Lexus / Porsche"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-sm text-slate-900 dark:text-white"
                          />
                          {vErrors.brand && (
                            <p className="text-[11px] text-rose-500 mt-1">{vErrors.brand.message}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                            Model
                          </label>
                          <input
                            type="text"
                            {...vehicleForm.register('model')}
                            placeholder="Land Cruiser / ES 350"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-sm text-slate-900 dark:text-white"
                          />
                          {vErrors.model && (
                            <p className="text-[11px] text-rose-500 mt-1">{vErrors.model.message}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                            Year
                          </label>
                          <input
                            type="number"
                            {...vehicleForm.register('year', { valueAsNumber: true })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-sm font-mono text-slate-900 dark:text-white"
                          />
                          {vErrors.year && (
                            <p className="text-[11px] text-rose-500 mt-1">{vErrors.year.message}</p>
                          )}
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                            Oman Plate #
                          </label>
                          <input
                            type="text"
                            {...vehicleForm.register('registrationNumber')}
                            placeholder="4821 MS"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-sm font-mono uppercase text-slate-900 dark:text-white"
                          />
                          {vErrors.registrationNumber && (
                            <p className="text-[11px] text-rose-500 mt-1">
                              {vErrors.registrationNumber.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                            Body Type
                          </label>
                          <select
                            {...vehicleForm.register('vehicleType')}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-sm text-slate-900 dark:text-white"
                          >
                            {['Sedan', 'SUV', 'Coupe', 'Hatchback', 'Truck', 'EV', 'Van'].map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                            Fuel
                          </label>
                          <select
                            {...vehicleForm.register('fuelType')}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-sm text-slate-900 dark:text-white"
                          >
                            {['Petrol', 'Diesel', 'Hybrid', 'Electric', 'Plug-in Hybrid'].map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                            Odometer (km)
                          </label>
                          <input
                            type="number"
                            {...vehicleForm.register('mileage', { valueAsNumber: true })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2D] text-sm font-mono text-slate-900 dark:text-white"
                          />
                          {vErrors.mileage && (
                            <p className="text-[11px] text-rose-500 mt-1">{vErrors.mileage.message}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="submit"
                          disabled={vehicleForm.formState.isSubmitting}
                          className="px-4 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold"
                        >
                          {vehicleForm.formState.isSubmitting ? 'Saving...' : 'Save & Select Vehicle'}
                        </button>
                      </div>
                    </form>
                  ) : null}

                  {vehicles.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {vehicles.map((v) => {
                        const active = v.id === selectedVehicleId;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setSelectedVehicleId(v.id)}
                            className={`text-left rounded-xl border p-4 transition-all ${
                              active
                                ? 'border-[#2878FF] bg-[#2878FF]/10'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono text-[#39C6E8]">
                                {v.registrationNumber}
                              </span>
                              <span className="text-xs text-slate-500 font-mono">
                                {v.mileage.toLocaleString()} km
                              </span>
                            </div>
                            <p className="text-base font-bold text-slate-900 dark:text-white mt-1">
                              {v.year} {v.brand} {v.model}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              {v.vehicleType} · {v.fuelType} · {v.transmission}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* STEP 3: LOCATION */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    3. Select Oman Workshop Hub
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Each DreamonX hub runs dedicated diagnostic bays and OEM tooling.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLocationMap((m) => !m)}
                  className="text-xs font-semibold text-[#2878FF] dark:text-[#39C6E8] hover:underline"
                >
                  {showLocationMap ? 'Hide Map' : 'View Locations on Map'}
                </button>
              </div>

              <div className="space-y-3">
                {activeLocations.map((loc) => {
                  const active = loc.id === selectedLocation?.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setSelectedLocationId(loc.id);
                        setSelectedTimeSlot('');
                      }}
                      className={`w-full text-left rounded-xl border p-5 transition-all flex items-start justify-between gap-4 ${
                        active
                          ? 'border-[#2878FF] bg-[#2878FF]/10'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-[#2878FF] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-base font-bold text-slate-900 dark:text-white">
                            {loc.name}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {loc.address}
                          </p>
                          <p className="text-xs font-mono text-slate-500 mt-1.5">
                            Hours: {String(loc.openHour).padStart(2, '0')}:00–
                            {String(loc.closeHour).padStart(2, '0')}:00 · {loc.capacityPerSlot} service bays ·{' '}
                            {formatClosedDaysLabel(loc.closedDays)}
                          </p>
                        </div>
                      </div>
                      {active && <CheckCircle2 className="w-5 h-5 text-[#2878FF] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {showLocationMap && (
                <WorkshopMap
                  locations={activeLocations}
                  selectedLocationId={selectedLocation?.id}
                  onSelectLocation={(id) => {
                    setSelectedLocationId(id);
                    setSelectedTimeSlot('');
                  }}
                />
              )}
            </div>
          )}

          {/* STEP 4: PREFERRED DATE */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  4. Select Preferred Date
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Pick a service date at {selectedLocation?.name}. Oman Friday closures are validated automatically.
                </p>
              </div>

              <div className="max-w-sm">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Appointment Date (Asia/Muscat)
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    min={getTodayOmanIso()}
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedTimeSlot('');
                    }}
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                  />
                </div>
              </div>

              {isSelectedDateClosed && selectedLocation && (
                <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs">
                  {selectedLocation.name} is {formatClosedDaysLabel(selectedLocation.closedDays).toLowerCase()}. Please choose a working day (Saturday through Thursday).
                </div>
              )}
            </div>
          )}

          {/* STEP 5: AVAILABLE TIME SLOTS */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    5. Real-Time Available Bay Slots
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Live capacity for {formatOmanDate(selectedDate)} · {selectedService?.durationMins || 60} min bay lock
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    selectedLocation?.id && void loadLiveSlots(selectedLocation.id, selectedDate)
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2878FF] hover:underline"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingSlots ? 'animate-spin' : ''}`} />
                  Refresh Live Slots
                </button>
              </div>

              {computedSlots.length === 0 ? (
                <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                  No open bays on this date. Try selecting another operating day in Step 4.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {computedSlots.map((slot) => {
                    const active = slot.timeSlot === selectedTimeSlot;
                    return (
                      <button
                        key={slot.timeSlot}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => {
                          setSelectedTimeSlot(slot.timeSlot);
                          setSelectedBayIndex(slot.nextFreeBayIndex || 1);
                          setSelectedMechanicId('auto');
                        }}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          !slot.isAvailable
                            ? 'border-slate-200 dark:border-slate-800 opacity-45 cursor-not-allowed'
                            : active
                            ? 'border-[#2878FF] bg-[#2878FF]/10'
                            : 'border-slate-200 dark:border-slate-800 hover:border-[#2878FF]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                            {slot.timeSlot}
                          </span>
                          <Clock className="w-4 h-4 text-[#39C6E8]" />
                        </div>
                        <p className="text-xs text-slate-500 mt-1.5">
                          {slot.isAvailable
                            ? `${slot.availableBays}/${slot.totalBays} bays open`
                            : slot.reason || 'Unavailable'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 6: TECHNICIAN */}
          {step === 6 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  6. Select a Certified Specialist
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {settings.allowMechanicSelection
                    ? `Choose an available specialist for ${selectedTimeSlot} or let us auto-assign.`
                    : 'Technician auto-assignment is active for optimal workshop dispatch.'}
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setSelectedMechanicId('auto')}
                  className={`w-full text-left rounded-xl border p-4 transition-all flex items-center justify-between ${
                    selectedMechanicId === 'auto'
                      ? 'border-[#2878FF] bg-[#2878FF]/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <UserCheck className="w-5 h-5 text-[#39C6E8]" />
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Auto-assign Best Available Specialist
                      </p>
                      <p className="text-xs text-slate-500">
                        Matched by service discipline and Bay #{selectedBayIndex} dispatch priority.
                      </p>
                    </div>
                  </div>
                  {selectedMechanicId === 'auto' && <Check className="w-5 h-5 text-[#2878FF]" />}
                </button>

                {settings.allowMechanicSelection &&
                  availableMechanicsForSlot.map((m) => {
                    const active = selectedMechanicId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMechanicId(m.id)}
                        className={`w-full text-left rounded-xl border p-4 transition-all flex items-center justify-between gap-4 ${
                          active
                            ? 'border-[#2878FF] bg-[#2878FF]/10'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-900">
                            <SmartImage
                              src={m.photoUrl}
                              alt={m.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                              {m.name}
                            </p>
                            <p className="text-xs text-[#2878FF] dark:text-[#39C6E8]">
                              {m.title} · ★ {m.rating?.toFixed(2) || '4.90'}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {m.specialties.join(' · ')}
                            </p>
                          </div>
                        </div>
                        {active && <Check className="w-5 h-5 text-[#2878FF] shrink-0" />}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* STEP 7: NOTES & PROMO CODE */}
          {step === 7 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  7. Additional Notes &amp; Promo Code
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Share driving symptoms or apply an active DreamonX Oman promotional code.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Service Notes or Symptoms (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Example: A/C cooling drop at highway speeds or front brake squeak..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
              </div>

              {/* Coupon input */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Promotional Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter promo code"
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono uppercase text-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="px-4 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold"
                  >
                    Apply
                  </button>
                </div>
                {pricing.couponError && (
                  <p className="text-xs text-amber-500">{pricing.couponError}</p>
                )}
                {coupons.filter((c) => c.active).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {coupons
                      .filter((c) => c.active)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleApplyCoupon(c.code)}
                          className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors ${
                            appliedCouponCode === c.code
                              ? 'border-[#2878FF] bg-[#2878FF]/10 text-[#2878FF] dark:text-[#39C6E8]'
                              : 'border-slate-200 dark:border-slate-700 hover:border-[#2878FF] text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {c.code} · {c.discountType === 'percent' ? `${c.discountValue}%` : formatOMR(c.discountValue)}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 8: REVIEW */}
          {step === 8 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  8. Review Appointment Summary
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Verify all Oman workshop and OMR pricing details before selecting payment.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071426] p-5 grid sm:grid-cols-2 gap-5 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Service</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {selectedService?.name}
                  </p>
                  <p className="text-xs font-mono text-slate-500 mt-0.5">
                    {selectedService?.durationMins} mins · Warranty {selectedService?.warrantyMonths || 12} mo
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Vehicle</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {selectedVehicle
                      ? `${selectedVehicle.year} ${selectedVehicle.brand} ${selectedVehicle.model}`
                      : '—'}
                  </p>
                  <p className="text-xs font-mono text-slate-500 mt-0.5">
                    {selectedVehicle?.registrationNumber} · {selectedVehicle?.fuelType}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Workshop &amp; Bay</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {selectedLocation?.name}
                  </p>
                  <p className="text-xs font-mono text-[#39C6E8] mt-0.5">
                    {formatOmanDate(selectedDate)} at {selectedTimeSlot} · Bay #{selectedBayIndex}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Assigned Technician</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {chosenMechanic?.name || 'Auto-assigned Specialist'}
                  </p>
                  {notes && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{notes}</p>}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#39C6E8] shrink-0 mt-0.5" />
                <span>
                  Free rescheduling or cancellation is available up to{' '}
                  <strong className="font-mono">{settings.cancellationWindowHours} hours</strong>{' '}
                  before your scheduled bay window (Muscat Time, GMT+4).
                </span>
              </div>
            </div>
          )}

          {/* STEP 9: PAYMENT */}
          {step === 9 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  9. Choose Payment Method (OMR)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Transparent Omani Rial settlement with an itemized digital invoice upon booking.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`w-full text-left rounded-xl border p-5 transition-all flex items-start justify-between gap-4 ${
                    paymentMethod === 'cash'
                      ? 'border-[#2878FF] bg-[#2878FF]/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Banknote className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Pay at Workshop (Cash or Oman Debit/Credit POS Terminal)
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Reserve your bay now and settle {formatOMR(pricing.totalAmount)} at vehicle pickup after final inspection.
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-emerald-500 shrink-0">Available</span>
                </button>

                <button
                  type="button"
                  disabled={!paymentConfig.onlinePaymentsConfigured}
                  onClick={() => {
                    if (paymentConfig.onlinePaymentsConfigured) {
                      setPaymentMethod('online');
                    }
                  }}
                  className={`w-full text-left rounded-xl border p-5 transition-all flex items-start justify-between gap-4 ${
                    !paymentConfig.onlinePaymentsConfigured
                      ? 'border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed bg-slate-50 dark:bg-[#071426]/60'
                      : paymentMethod === 'online'
                      ? 'border-[#2878FF] bg-[#2878FF]/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <CreditCard className="w-5 h-5 text-[#39C6E8] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Online Card Checkout (OMR Gateway)
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {paymentConfig.onlinePaymentsConfigured
                          ? 'Initializes a verified server-side Stripe PaymentIntent in OMR (baisa minor units).'
                          : 'Online card gateway requires STRIPE_SECRET_KEY configuration on the server. Use Pay at Workshop above to confirm your booking.'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-500 shrink-0">
                    {paymentConfig.onlinePaymentsConfigured ? 'Ready' : 'Unavailable'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 10: CONFIRMED */}
          {step === 10 && confirmedResult && (
            <div className="text-center py-6 space-y-5">
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <p className="text-xs font-mono text-[#39C6E8] uppercase">
                  DreamonX Oman · Bay Lock Confirmed
                </p>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  Appointment {confirmedResult.booking.reference} Scheduled
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-md mx-auto">
                  {confirmedResult.booking.serviceName} for {confirmedResult.booking.vehicleSummary}{' '}
                  on <span className="font-mono">{formatOmanDate(confirmedResult.booking.date)}</span> at{' '}
                  <span className="font-mono">{confirmedResult.booking.timeSlot}</span>.
                </p>
              </div>

              <div className="max-w-md mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071426] p-4 text-xs space-y-2 text-left">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Number</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {confirmedResult.payment.invoiceNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Amount</span>
                  <span className="font-mono font-bold text-[#2878FF] dark:text-[#39C6E8]">
                    {formatOMR(confirmedResult.booking.totalAmount, true)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Method</span>
                  <span className="text-slate-900 dark:text-white">
                    {formatPaymentMethod(confirmedResult.booking.paymentMethod)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Status</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-300">
                    {formatPaymentStatus(confirmedResult.booking.paymentStatus).label}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvoice(true)}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-white hover:border-[#2878FF]"
                >
                  View Digital Invoice
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard')}
                  className="px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold"
                >
                  Open Customer Dashboard
                </button>
              </div>
            </div>
          )}

          {/* Footer Navigation Controls */}
          {step < 10 && (
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              {step < 9 ? (
                <button
                  type="button"
                  disabled={!canProceedFromStep()}
                  onClick={() => {
                    setErrorMsg(null);
                    setStep((s) => Math.min(9, s + 1));
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] disabled:opacity-40 text-white text-sm font-semibold"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || !profile}
                  onClick={() => void handleConfirmBooking()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] disabled:opacity-40 text-white text-sm font-semibold"
                >
                  {submitting ? 'Locking Bay...' : 'Confirm & Lock Appointment'}
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sticky Live Pricing & Summary Rail */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
            <Wrench className="w-4 h-4 text-[#39C6E8]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Live Booking Summary
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Service</span>
              <span className="font-medium text-slate-900 dark:text-white text-right">
                {selectedService?.name || 'Not selected'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Vehicle</span>
              <span className="font-medium text-slate-900 dark:text-white text-right">
                {selectedVehicle
                  ? `${selectedVehicle.year} ${selectedVehicle.brand} ${selectedVehicle.model}`
                  : 'Not selected'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Workshop</span>
              <span className="font-medium text-slate-900 dark:text-white text-right">
                {selectedLocation?.name || 'Not selected'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Bay Window</span>
              <span className="font-mono text-slate-900 dark:text-white text-right">
                {formatOmanDate(selectedDate)} {selectedTimeSlot ? `· ${selectedTimeSlot}` : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Technician</span>
              <span className="font-medium text-slate-900 dark:text-white text-right">
                {chosenMechanic?.name || 'Auto-assign'}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Service Price</span>
              <span className="font-mono text-slate-900 dark:text-white">
                {formatOMR(pricing.subtotal)}
              </span>
            </div>
            {pricing.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-500">
                <span>Promo ({matchedCoupon?.code})</span>
                <span className="font-mono">-{formatOMR(pricing.couponDiscount)}</span>
              </div>
            )}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Total Due</span>
              <span className="text-xl font-bold font-mono text-[#2878FF] dark:text-[#39C6E8]">
                {formatOMR(pricing.totalAmount)}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {showInvoice && confirmedResult && (
        <InvoiceModal
          booking={confirmedResult.booking}
          payment={confirmedResult.payment}
          businessName={settings.businessName}
          supportEmail={settings.supportEmail}
          supportPhone={settings.supportPhone}
          onClose={() => setShowInvoice(false)}
        />
      )}
    </PageTransition>
  );
};
