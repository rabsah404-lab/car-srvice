import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Bell,
  Calendar,
  Car,
  CheckCircle2,
  Edit3,
  Plus,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { compressImageToDataUrl } from '../lib/imageUpload';
import { formatOMR, formatOmanDate } from '../lib/oman';
import { reminderFormSchema, vehicleSchema } from '../lib/validation';
import {
  createReminder,
  removeReminder,
  removeVehicle,
  saveVehicle,
  toggleReminderComplete,
} from '../services/firestoreService';
import { Vehicle } from '../types/autocare';
import { PageTransition, SmartImage } from '../components/ui/MotionPrimitives';

type VehicleValues = z.infer<typeof vehicleSchema>;
type ReminderValues = z.infer<typeof reminderFormSchema>;

export const VehiclesPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const { profile } = useAuth();
  const { vehicles, bookings, reminders } = useData();

  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const vForm = useForm<VehicleValues>({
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
      mileage: 15000,
    },
  });

  const rForm = useForm<ReminderValues>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: {
      vehicleId: '',
      title: '',
      dueDate: '',
      dueMileage: undefined,
      priority: 'upcoming',
    },
  });

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === (selectedVehicleId || vehicles[0]?.id)) || null,
    [vehicles, selectedVehicleId]
  );

  const openAddModal = () => {
    setEditingVehicle(null);
    setPhotoPreview('');
    setErrorMsg(null);
    vForm.reset({
      brand: '',
      model: '',
      year: new Date().getFullYear(),
      registrationNumber: '',
      vehicleType: 'Sedan',
      fuelType: 'Petrol',
      transmission: 'Automatic',
      color: '',
      mileage: 15000,
    });
    setShowVehicleModal(true);
  };

  const openEditModal = (v: Vehicle) => {
    setEditingVehicle(v);
    setPhotoPreview(v.imageUrl || '');
    setErrorMsg(null);
    vForm.reset({
      brand: v.brand,
      model: v.model,
      year: v.year,
      registrationNumber: v.registrationNumber,
      vehicleType: v.vehicleType,
      fuelType: v.fuelType,
      transmission: v.transmission,
      color: v.color || '',
      mileage: v.mileage,
    });
    setShowVehicleModal(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoPreview(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process vehicle image.');
    }
  };

  const onSubmitVehicle = async (values: VehicleValues) => {
    if (!profile) return;
    setErrorMsg(null);
    try {
      const saved = await saveVehicle(
        profile.uid,
        {
          ...values,
          imageUrl: photoPreview || undefined,
        },
        editingVehicle || undefined
      );
      setSelectedVehicleId(saved.id);
      setShowVehicleModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save vehicle.');
    }
  };

  const onSubmitReminder = async (values: ReminderValues) => {
    if (!profile || !activeVehicle) return;
    setErrorMsg(null);
    try {
      await createReminder(profile.uid, {
        vehicleId: activeVehicle.id,
        vehicleSummary: `${activeVehicle.year} ${activeVehicle.brand} ${activeVehicle.model}`,
        title: values.title,
        dueDate: values.dueDate || undefined,
        dueMileage: values.dueMileage,
        priority: values.priority,
      });
      rForm.reset({
        vehicleId: activeVehicle.id,
        title: '',
        dueDate: '',
        dueMileage: undefined,
        priority: 'upcoming',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add reminder.');
    }
  };

  if (!profile) {
    return (
      <PageTransition className="max-w-3xl mx-auto px-4 py-20 text-center">
        <Car className="w-10 h-10 text-[#39C6E8] mx-auto mb-4" />
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          DreamonX Vehicle Garage &amp; Maintenance Ledger
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 mb-6">
          Sign in to register your vehicles, track service timelines, and manage smart maintenance alerts.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/auth')}
          className="px-6 py-3 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold"
        >
          Sign In to Continue
        </button>
      </PageTransition>
    );
  }

  const activeBookings = activeVehicle
    ? bookings.filter((b) => b.vehicleId === activeVehicle.id)
    : [];
  const activeReminders = activeVehicle
    ? reminders.filter((r) => r.vehicleId === activeVehicle.id)
    : [];

  const vErrors = vForm.formState.errors;
  const rErrors = rForm.formState.errors;

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Vehicles &amp; Maintenance Alerts
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Manage specifications, kilometer odometer records, service timelines, and preventative reminders.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Vehicle
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {vehicles.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-12 text-center">
          <Car className="w-10 h-10 text-[#39C6E8] mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            No vehicles registered yet
          </h2>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Register your first vehicle to unlock instant bay booking and 6-month Oman climate service alerts.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold"
          >
            Register First Vehicle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Vehicle Cards List */}
          <div className="lg:col-span-5 space-y-4">
            {vehicles.map((v) => {
              const selected = activeVehicle?.id === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedVehicleId(v.id)}
                  className={`cursor-pointer rounded-xl border overflow-hidden transition-all bg-white dark:bg-[#0D1B2D] ${
                    selected
                      ? 'border-[#2878FF] shadow-lg'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex gap-4 p-4">
                    <div className="w-24 h-20 rounded-lg overflow-hidden shrink-0 bg-slate-900">
                      <SmartImage
                        src={v.imageUrl}
                        alt={`${v.brand} ${v.model}`}
                        fallbackLabel={v.brand}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-[#2878FF] dark:text-[#39C6E8]">
                          {v.registrationNumber}
                        </span>
                        <span className="text-xs font-mono text-slate-500">
                          {v.mileage.toLocaleString()} km
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
                        {v.year} {v.brand} {v.model}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {v.vehicleType} · {v.fuelType} · {v.transmission}
                      </p>
                      <div className="flex items-center gap-3 mt-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(v);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#2878FF]"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        {confirmDeleteId === v.id ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-2 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                void removeVehicle(v.id);
                                setConfirmDeleteId(null);
                              }}
                              className="text-rose-500 font-semibold hover:underline"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-slate-400"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(v.id);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Vehicle Maintenance Timeline & Reminders */}
          {activeVehicle && (
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-mono text-[#39C6E8]">
                      {activeVehicle.registrationNumber} · {activeVehicle.color || 'Factory Finish'}
                    </p>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                      {activeVehicle.year} {activeVehicle.brand} {activeVehicle.model}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="px-4 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold"
                  >
                    Book Service for Vehicle
                  </button>
                </div>

                {/* Smart Maintenance Reminders */}
                <div className="mt-6">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                    <Bell className="w-4 h-4 text-[#39C6E8]" />
                    Smart Maintenance Reminders
                  </h3>

                  <div className="space-y-2.5 mb-5">
                    {activeReminders.length === 0 ? (
                      <p className="text-xs text-slate-500">No reminders set for this vehicle.</p>
                    ) : (
                      activeReminders.map((rem) => (
                        <div
                          key={rem.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#071426]"
                        >
                          <button
                            type="button"
                            onClick={() => void toggleReminderComplete(rem)}
                            className="flex items-center gap-3 text-left flex-1"
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                rem.completed ? 'text-emerald-500' : 'text-slate-400'
                              }`}
                            />
                            <div>
                              <p
                                className={`text-sm font-medium ${
                                  rem.completed
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                {rem.title}
                              </p>
                              <p className="text-xs font-mono text-slate-500">
                                {rem.priority.toUpperCase()}
                                {rem.dueDate ? ` · Due ${formatOmanDate(rem.dueDate)}` : ''}
                                {rem.dueMileage ? ` · ${rem.dueMileage.toLocaleString()} km` : ''}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeReminder(rem.id)}
                            aria-label="Delete reminder"
                            className="p-1.5 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Quick Add Reminder */}
                  <form
                    onSubmit={(e) => {
                      rForm.setValue('vehicleId', activeVehicle.id);
                      void rForm.handleSubmit(onSubmitReminder)(e);
                    }}
                    className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800"
                    noValidate
                  >
                    <div className="grid sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          {...rForm.register('title')}
                          placeholder="Add reminder (e.g. A/C Filter Check)"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs text-slate-900 dark:text-white"
                        />
                        {rErrors.title && (
                          <p className="text-[11px] text-rose-500 mt-1">{rErrors.title.message}</p>
                        )}
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="date"
                          {...rForm.register('dueDate')}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs font-mono text-slate-900 dark:text-white"
                        />
                        {rErrors.dueDate && (
                          <p className="text-[11px] text-rose-500 mt-1">{rErrors.dueDate.message}</p>
                        )}
                      </div>
                      <div className="sm:col-span-2">
                        <select
                          {...rForm.register('priority')}
                          className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-xs text-slate-900 dark:text-white"
                        >
                          <option value="routine">Routine</option>
                          <option value="upcoming">Upcoming</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={rForm.formState.isSubmitting}
                        className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-xs font-semibold h-[34px]"
                      >
                        Add Alert
                      </button>
                    </div>
                  </form>
                </div>

                {/* Vehicle Service History */}
                <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                    <Wrench className="w-4 h-4 text-[#2878FF]" />
                    Workshop Service History ({activeBookings.length})
                  </h3>
                  {activeBookings.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No workshop appointments recorded for this vehicle yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {activeBookings.map((b) => (
                        <div
                          key={b.id}
                          className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {b.serviceName}
                            </p>
                            <p className="font-mono text-slate-500 mt-0.5">
                              {b.reference} · <Calendar className="w-3 h-3 inline" />{' '}
                              {formatOmanDate(b.date)} {b.timeSlot}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-bold text-slate-900 dark:text-white">
                              {formatOMR(b.totalAmount)}
                            </p>
                            <p className="text-[#39C6E8] font-medium">{b.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Vehicle Modal */}
      <AnimatePresence>
        {showVehicleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowVehicleModal(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 z-10 max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {editingVehicle ? 'Edit Vehicle Specifications' : 'Register New Vehicle'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowVehicleModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={vForm.handleSubmit(onSubmitVehicle)} className="space-y-4" noValidate>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Brand
                    </label>
                    <input
                      type="text"
                      {...vForm.register('brand')}
                      placeholder="Toyota / Lexus"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                    />
                    {vErrors.brand && (
                      <p className="text-[11px] text-rose-500 mt-1">{vErrors.brand.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Model
                    </label>
                    <input
                      type="text"
                      {...vForm.register('model')}
                      placeholder="Land Cruiser"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                    />
                    {vErrors.model && (
                      <p className="text-[11px] text-rose-500 mt-1">{vErrors.model.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Year
                    </label>
                    <input
                      type="number"
                      {...vForm.register('year', { valueAsNumber: true })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono text-slate-900 dark:text-white"
                    />
                    {vErrors.year && (
                      <p className="text-[11px] text-rose-500 mt-1">{vErrors.year.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Oman Plate #
                    </label>
                    <input
                      type="text"
                      placeholder="4821 MS"
                      {...vForm.register('registrationNumber')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono uppercase text-slate-900 dark:text-white"
                    />
                    {vErrors.registrationNumber && (
                      <p className="text-[11px] text-rose-500 mt-1">
                        {vErrors.registrationNumber.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Odometer (km)
                    </label>
                    <input
                      type="number"
                      {...vForm.register('mileage', { valueAsNumber: true })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm font-mono text-slate-900 dark:text-white"
                    />
                    {vErrors.mileage && (
                      <p className="text-[11px] text-rose-500 mt-1">{vErrors.mileage.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Vehicle Type
                    </label>
                    <select
                      {...vForm.register('vehicleType')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                    >
                      {['Sedan', 'SUV', 'Coupe', 'Hatchback', 'Truck', 'EV', 'Van'].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Fuel Type
                    </label>
                    <select
                      {...vForm.register('fuelType')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                    >
                      {['Petrol', 'Diesel', 'Hybrid', 'Electric', 'Plug-in Hybrid'].map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Transmission
                    </label>
                    <select
                      {...vForm.register('transmission')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                    >
                      {['Automatic', 'Manual', 'Dual-Clutch', 'Single-Speed EV'].map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Exterior Color (Optional)
                    </label>
                    <input
                      type="text"
                      {...vForm.register('color')}
                      placeholder="Pearl White"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white"
                    />
                    {vErrors.color && (
                      <p className="text-[11px] text-rose-500 mt-1">{vErrors.color.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Vehicle Photo (Optional)
                    </label>
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer hover:border-[#2878FF] w-full justify-center">
                      <Upload className="w-3.5 h-3.5" />
                      {photoPreview ? 'Replace Photo' : 'Upload JPEG / PNG / WebP'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handlePhotoUpload(e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowVehicleModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={vForm.formState.isSubmitting}
                    className="px-5 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold"
                  >
                    {vForm.formState.isSubmitting ? 'Saving...' : 'Save Vehicle'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
};
