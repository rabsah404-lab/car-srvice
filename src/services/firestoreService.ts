import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  buildSlotLockKey,
  generateBookingReference,
  generateInvoiceNumber,
  isValidEmployeeTransition,
} from '../lib/bookingEngine';
import { formatOMR } from '../lib/oman';
import {
  DEFAULT_COUPONS,
  DEFAULT_LOCATIONS,
  DEFAULT_MECHANICS,
  DEFAULT_PACKAGES,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  normalizeCouponForOman,
  normalizeLocationForOman,
  normalizeMechanicForOman,
  normalizePackageForOman,
  normalizeServiceForOman,
  normalizeSettingsForOman,
} from '../data/seedCatalog';
import {
  ActivityLog,
  Booking,
  BookingStatus,
  BookingStatusHistory,
  ContactMessage,
  Coupon,
  MaintenanceReminder,
  Mechanic,
  NotificationItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ReviewItem,
  ServiceItem,
  ServicePackage,
  SlotReservation,
  UserProfile,
  UserRole,
  Vehicle,
  WorkshopLocation,
  WorkshopSettings,
} from '../types/autocare';

function cleanPayload<T extends object>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export async function dispatchEmailNotification(params: {
  to: string;
  subject: string;
  text: string;
}) {
  try {
    const user = auth.currentUser;
    if (!user) return;
    const token = await user.getIdToken();
    await fetch('/api/notifications/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
  } catch {
    // Email notification is best-effort and never blocks primary booking workflow
  }
}

export async function seedCatalogIfEmpty(): Promise<boolean> {
  try {
    const servicesSnap = await getDocs(collection(db, 'services'));
    if (!servicesSnap.empty) {
      return false;
    }

    const batch = writeBatch(db);
    for (const s of DEFAULT_SERVICES) {
      batch.set(doc(db, 'services', s.id), cleanPayload(s as unknown as Record<string, unknown>));
    }
    for (const p of DEFAULT_PACKAGES) {
      batch.set(doc(db, 'packages', p.id), cleanPayload(p as unknown as Record<string, unknown>));
    }
    for (const loc of DEFAULT_LOCATIONS) {
      batch.set(doc(db, 'locations', loc.id), cleanPayload(loc as unknown as Record<string, unknown>));
    }
    for (const m of DEFAULT_MECHANICS) {
      batch.set(doc(db, 'mechanics', m.id), cleanPayload(m as unknown as Record<string, unknown>));
    }
    for (const c of DEFAULT_COUPONS) {
      batch.set(doc(db, 'coupons', c.id), cleanPayload(c as unknown as Record<string, unknown>));
    }
    batch.set(
      doc(db, 'settings', 'workshop'),
      cleanPayload(DEFAULT_SETTINGS as unknown as Record<string, unknown>)
    );
    await batch.commit();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'services');
  }
}

/**
 * Silently synchronizes legacy catalog records (USD prices, Bayview locations, .jpg images,
 * and AutoCare Pro naming) to DreamonX Oman / OMR / WebP format when platform operator signs in.
 */
export async function syncDreamonxOmanCatalogIfNeeded(): Promise<number> {
  try {
    const [servicesSnap, packagesSnap, locationsSnap, mechanicsSnap, couponsSnap] = await Promise.all([
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'packages')),
      getDocs(collection(db, 'locations')),
      getDocs(collection(db, 'mechanics')),
      getDocs(collection(db, 'coupons')),
    ]);

    const batch = writeBatch(db);
    const now = new Date().toISOString();
    let updatedCount = 0;

    for (const docSnap of servicesSnap.docs) {
      const raw = docSnap.data() as ServiceItem;
      const next = normalizeServiceForOman(raw);
      if (
        raw.imageUrl !== next.imageUrl ||
        raw.price !== next.price ||
        raw.name !== next.name
      ) {
        batch.set(
          doc(db, 'services', docSnap.id),
          cleanPayload({ ...next, updatedAt: now })
        );
        updatedCount += 1;
      }
    }

    for (const docSnap of packagesSnap.docs) {
      const raw = docSnap.data() as ServicePackage;
      const next = normalizePackageForOman(raw);
      if (raw.price !== next.price || raw.name !== next.name) {
        batch.set(
          doc(db, 'packages', docSnap.id),
          cleanPayload({ ...next, updatedAt: now })
        );
        updatedCount += 1;
      }
    }

    for (const docSnap of locationsSnap.docs) {
      const raw = docSnap.data() as WorkshopLocation;
      const next = normalizeLocationForOman(raw);
      if (raw.name !== next.name || raw.address !== next.address || raw.city !== next.city) {
        batch.set(doc(db, 'locations', docSnap.id), cleanPayload(next));
        updatedCount += 1;
      }
    }

    for (const docSnap of mechanicsSnap.docs) {
      const raw = docSnap.data() as Mechanic;
      const next = normalizeMechanicForOman(raw);
      if (raw.photoUrl !== next.photoUrl || raw.locationId !== next.locationId) {
        batch.set(
          doc(db, 'mechanics', docSnap.id),
          cleanPayload({ ...next, updatedAt: now })
        );
        updatedCount += 1;
      }
    }

    for (const docSnap of couponsSnap.docs) {
      const raw = docSnap.data() as Coupon;
      const next = normalizeCouponForOman(raw);
      if (
        raw.discountValue !== next.discountValue ||
        raw.minSpend !== next.minSpend ||
        raw.description !== next.description
      ) {
        batch.set(doc(db, 'coupons', docSnap.id), cleanPayload(next));
        updatedCount += 1;
      }
    }

    const normalizedSettings = normalizeSettingsForOman(null);
    batch.set(
      doc(db, 'settings', 'workshop'),
      cleanPayload({ ...normalizedSettings, updatedAt: now })
    );
    updatedCount += 1;

    if (updatedCount > 0) {
      await batch.commit();
    }
    return updatedCount;
  } catch (err) {
    console.warn('Oman catalog sync skipped:', err);
    return 0;
  }
}

export async function logActivity(params: {
  actorId: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
}) {
  const id = makeId('log');
  const entry: ActivityLog = cleanPayload({
    id,
    actorId: params.actorId,
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details,
    createdAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'activityLogs', id), entry);
  } catch (err) {
    console.warn('Activity log skipped:', err);
  }
}

// ---------------------------------------------------------------------------
// Vehicles & Smart Maintenance Reminders
// ---------------------------------------------------------------------------

export async function saveVehicle(
  ownerId: string,
  payload: Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingVehicle?: Vehicle
): Promise<Vehicle> {
  const now = new Date().toISOString();
  const id = existingVehicle ? existingVehicle.id : makeId('veh');
  const record: Vehicle = cleanPayload({
    ...payload,
    id,
    ownerId,
    createdAt: existingVehicle ? existingVehicle.createdAt : now,
    updatedAt: now,
  });

  try {
    if (existingVehicle) {
      await updateDoc(doc(db, 'vehicles', id), {
        brand: record.brand,
        model: record.model,
        year: record.year,
        registrationNumber: record.registrationNumber,
        vehicleType: record.vehicleType,
        fuelType: record.fuelType,
        transmission: record.transmission,
        color: record.color || '',
        mileage: record.mileage,
        imageUrl: record.imageUrl || '',
        updatedAt: now,
      });
    } else {
      await setDoc(doc(db, 'vehicles', id), record);
      // Automatically create smart baseline maintenance reminder for new vehicle (in km)
      const nextMileage = Math.ceil((record.mileage + 5000) / 500) * 500;
      const dueDateObj = new Date();
      dueDateObj.setMonth(dueDateObj.getMonth() + 6);
      const dueDate = dueDateObj.toISOString().slice(0, 10);
      const remId = makeId('rem');
      const reminder: MaintenanceReminder = {
        id: remId,
        vehicleId: id,
        vehicleSummary: `${record.year} ${record.brand} ${record.model}`,
        customerId: ownerId,
        title:
          record.fuelType === 'Electric'
            ? 'HV Battery & Brake Fluid Inspection'
            : 'Synthetic Oil & Oman Heat Multi-Point Check',
        dueDate,
        dueMileage: nextMileage,
        priority: 'upcoming',
        completed: false,
        createdAt: now,
      };
      await setDoc(doc(db, 'maintenanceReminders', remId), reminder);
    }
    return record;
  } catch (err) {
    handleFirestoreError(
      err,
      existingVehicle ? OperationType.UPDATE : OperationType.CREATE,
      `vehicles/${id}`
    );
  }
}

export async function removeVehicle(vehicleId: string) {
  try {
    await deleteDoc(doc(db, 'vehicles', vehicleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `vehicles/${vehicleId}`);
  }
}

export async function createReminder(
  customerId: string,
  payload: Omit<MaintenanceReminder, 'id' | 'customerId' | 'createdAt' | 'completed'>
): Promise<MaintenanceReminder> {
  const id = makeId('rem');
  const reminder: MaintenanceReminder = cleanPayload({
    ...payload,
    id,
    customerId,
    completed: false,
    createdAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'maintenanceReminders', id), reminder);
    return reminder;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `maintenanceReminders/${id}`);
  }
}

export async function toggleReminderComplete(reminder: MaintenanceReminder) {
  try {
    await updateDoc(doc(db, 'maintenanceReminders', reminder.id), {
      completed: !reminder.completed,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `maintenanceReminders/${reminder.id}`);
  }
}

export async function removeReminder(reminderId: string) {
  try {
    await deleteDoc(doc(db, 'maintenanceReminders', reminderId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `maintenanceReminders/${reminderId}`);
  }
}

// ---------------------------------------------------------------------------
// Transactional Booking Creation (Double-Booking Prevention)
// ---------------------------------------------------------------------------

export interface CreateBookingInput {
  customer: UserProfile;
  vehicle: Vehicle;
  service: ServiceItem;
  location: WorkshopLocation;
  date: string;
  timeSlot: string;
  bayIndex: number;
  mechanic?: Mechanic | null;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  providerIntentId?: string;
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  totalAmount: number;
}

export async function createBookingTransaction(input: CreateBookingInput): Promise<{
  booking: Booking;
  payment: PaymentRecord;
}> {
  const now = new Date().toISOString();
  const bookingId = makeId('bkg');
  const paymentId = makeId('pay');
  const historyId = makeId('hist');
  const custNotifId = makeId('ntf');
  const staffNotifId = makeId('ntf');
  const reference = generateBookingReference();
  const invoiceNumber = generateInvoiceNumber();
  const lockKey = buildSlotLockKey(input.location.id, input.date, input.timeSlot, input.bayIndex);

  // Payments are always initialized cleanly as pending; online gateways must verify server-side
  const safePaymentStatus: PaymentStatus = 'pending';

  const booking: Booking = cleanPayload<Booking>({
    id: bookingId,
    reference,
    customerId: input.customer.uid,
    customerName: input.customer.displayName,
    customerEmail: input.customer.email,
    customerPhone: input.customer.phone || '',
    vehicleId: input.vehicle.id,
    vehicleSummary: `${input.vehicle.year} ${input.vehicle.brand} ${input.vehicle.model} (${input.vehicle.registrationNumber})`,
    serviceId: input.service.id,
    serviceName: input.service.name,
    serviceDurationMins: input.service.durationMins,
    locationId: input.location.id,
    locationName: input.location.name,
    date: input.date,
    timeSlot: input.timeSlot,
    mechanicId: input.mechanic?.id || undefined,
    mechanicUid: input.mechanic?.uid || undefined,
    mechanicName: input.mechanic?.name || 'Assigned at Workshop',
    notes: input.notes?.trim() || undefined,
    status: 'Pending',
    paymentMethod: input.paymentMethod,
    paymentStatus: safePaymentStatus,
    subtotal: input.subtotal,
    discountAmount: input.discountAmount,
    couponCode: input.couponCode || undefined,
    totalAmount: input.totalAmount,
    slotLockKey: lockKey,
    reviewed: false,
    createdAt: now,
    updatedAt: now,
  });

  const reservation: SlotReservation = cleanPayload<SlotReservation>({
    lockKey,
    bookingId,
    customerId: input.customer.uid,
    locationId: input.location.id,
    date: input.date,
    timeSlot: input.timeSlot,
    durationMins: input.service.durationMins,
    bayIndex: input.bayIndex,
    mechanicId: input.mechanic?.id || undefined,
    status: 'active',
    createdAt: now,
  });

  const payment: PaymentRecord = cleanPayload({
    id: paymentId,
    bookingId,
    bookingReference: reference,
    invoiceNumber,
    customerId: input.customer.uid,
    customerName: input.customer.displayName,
    mechanicUid: input.mechanic?.uid || undefined,
    amount: input.totalAmount,
    currency: 'OMR',
    method: input.paymentMethod,
    status: safePaymentStatus,
    providerIntentId: input.providerIntentId || undefined,
    createdAt: now,
    updatedAt: now,
  });

  const historyEntry: BookingStatusHistory = {
    id: historyId,
    bookingId,
    status: 'Pending',
    note: `Booking created for ${input.service.name} at ${input.location.name} (Bay ${input.bayIndex}).`,
    changedBy: input.customer.uid,
    changedByName: input.customer.displayName,
    changedByRole: input.customer.role,
    createdAt: now,
  };

  const customerNotification: NotificationItem = {
    id: custNotifId,
    recipientId: input.customer.uid,
    channel: 'user',
    type: 'booking_created',
    title: `Booking Scheduled: ${reference}`,
    message: `${input.service.name} booked for ${input.date} at ${input.timeSlot} (${input.location.name}).`,
    bookingId,
    read: false,
    createdAt: now,
  };

  const staffNotification: NotificationItem = {
    id: staffNotifId,
    recipientId: input.mechanic?.uid || 'WORKSHOP_CHANNEL',
    channel: 'admin',
    type: 'new_booking',
    title: `New Job ${reference}`,
    message: `${input.customer.displayName} booked ${input.service.name} on ${input.date} at ${input.timeSlot}.`,
    bookingId,
    read: false,
    createdAt: now,
  };

  try {
    await runTransaction(db, async (tx) => {
      const lockRef = doc(db, 'slotReservations', lockKey);
      const lockSnap = await tx.get(lockRef);
      if (lockSnap.exists() && lockSnap.data().status === 'active') {
        throw new Error(
          'SLOT_CONFLICT: This service bay was just reserved. Please pick another time slot.'
        );
      }

      tx.set(lockRef, reservation);
      tx.set(doc(db, 'bookings', bookingId), booking);
      tx.set(doc(db, 'bookings', bookingId, 'statusHistory', historyId), historyEntry);
      tx.set(doc(db, 'payments', paymentId), payment);
      tx.set(doc(db, 'notifications', custNotifId), customerNotification);
      tx.set(doc(db, 'notifications', staffNotifId), staffNotification);
    });

    if (input.customer.emailNotifications !== false) {
      void dispatchEmailNotification({
        to: input.customer.email,
        subject: `DreamonX Booking ${reference} Scheduled`,
        text: `Hi ${input.customer.displayName},\n\nYour ${input.service.name} appointment (${reference}) is scheduled for ${input.date} at ${input.timeSlot} at ${input.location.name}.\n\nTotal Due: ${formatOMR(input.totalAmount)}\nInvoice: ${invoiceNumber}`,
      });
    }

    return { booking, payment };
  } catch (err) {
    if (err instanceof Error && err.message.includes('SLOT_CONFLICT')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function rescheduleBookingTransaction(params: {
  booking: Booking;
  newDate: string;
  newTimeSlot: string;
  newBayIndex: number;
  actor: UserProfile;
}) {
  const now = new Date().toISOString();
  const newLockKey = buildSlotLockKey(
    params.booking.locationId,
    params.newDate,
    params.newTimeSlot,
    params.newBayIndex
  );
  const historyId = makeId('hist');
  const notifId = makeId('ntf');

  try {
    await runTransaction(db, async (tx) => {
      const newLockRef = doc(db, 'slotReservations', newLockKey);
      const newLockSnap = await tx.get(newLockRef);
      if (newLockSnap.exists() && newLockSnap.data().status === 'active') {
        throw new Error(
          'SLOT_CONFLICT: Selected slot was just claimed. Please choose another slot.'
        );
      }

      if (params.booking.slotLockKey) {
        const oldLockRef = doc(db, 'slotReservations', params.booking.slotLockKey);
        const oldSnap = await tx.get(oldLockRef);
        if (oldSnap.exists()) {
          tx.update(oldLockRef, { status: 'cancelled' });
        }
      }

      const newReservation: SlotReservation = cleanPayload<SlotReservation>({
        lockKey: newLockKey,
        bookingId: params.booking.id,
        customerId: params.booking.customerId,
        locationId: params.booking.locationId,
        date: params.newDate,
        timeSlot: params.newTimeSlot,
        durationMins: params.booking.serviceDurationMins || 60,
        bayIndex: params.newBayIndex,
        mechanicId: params.booking.mechanicId || undefined,
        status: 'active',
        createdAt: now,
      });

      tx.set(newLockRef, newReservation);
      tx.update(doc(db, 'bookings', params.booking.id), {
        date: params.newDate,
        timeSlot: params.newTimeSlot,
        slotLockKey: newLockKey,
        updatedAt: now,
      });
      tx.set(doc(db, 'bookings', params.booking.id, 'statusHistory', historyId), {
        id: historyId,
        bookingId: params.booking.id,
        status: params.booking.status,
        note: `Rescheduled from ${params.booking.date} ${params.booking.timeSlot} to ${params.newDate} ${params.newTimeSlot}.`,
        changedBy: params.actor.uid,
        changedByName: params.actor.displayName,
        changedByRole: params.actor.role,
        createdAt: now,
      });
      tx.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: params.booking.customerId,
        channel: 'user',
        type: 'booking_rescheduled',
        title: `Appointment Rescheduled: ${params.booking.reference}`,
        message: `New bay time: ${params.newDate} at ${params.newTimeSlot}.`,
        bookingId: params.booking.id,
        read: false,
        createdAt: now,
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('SLOT_CONFLICT')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${params.booking.id}`);
  }
}

export async function cancelBookingTransaction(params: {
  booking: Booking;
  actor: UserProfile;
  reason?: string;
}) {
  const now = new Date().toISOString();
  const historyId = makeId('hist');
  const custNotifId = makeId('ntf');
  const staffNotifId = makeId('ntf');

  try {
    await runTransaction(db, async (tx) => {
      if (params.booking.slotLockKey) {
        const lockRef = doc(db, 'slotReservations', params.booking.slotLockKey);
        const lockSnap = await tx.get(lockRef);
        if (lockSnap.exists()) {
          tx.update(lockRef, { status: 'cancelled' });
        }
      }

      tx.update(doc(db, 'bookings', params.booking.id), {
        status: 'Cancelled',
        updatedAt: now,
      });

      tx.set(doc(db, 'bookings', params.booking.id, 'statusHistory', historyId), {
        id: historyId,
        bookingId: params.booking.id,
        status: 'Cancelled',
        note: params.reason || 'Cancelled by user.',
        changedBy: params.actor.uid,
        changedByName: params.actor.displayName,
        changedByRole: params.actor.role,
        createdAt: now,
      });

      tx.set(doc(db, 'notifications', custNotifId), {
        id: custNotifId,
        recipientId: params.booking.customerId,
        channel: 'user',
        type: 'booking_cancelled',
        title: `Booking Cancelled: ${params.booking.reference}`,
        message: `Your appointment on ${params.booking.date} at ${params.booking.timeSlot} has been cancelled.`,
        bookingId: params.booking.id,
        read: false,
        createdAt: now,
      });

      tx.set(doc(db, 'notifications', staffNotifId), {
        id: staffNotifId,
        recipientId: params.booking.mechanicUid || 'WORKSHOP_CHANNEL',
        channel: 'admin',
        type: 'customer_cancellation',
        title: `Cancellation: ${params.booking.reference}`,
        message: `${params.booking.customerName || 'Customer'} cancelled ${params.booking.serviceName || 'service'}.`,
        bookingId: params.booking.id,
        read: false,
        createdAt: now,
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${params.booking.id}`);
  }
}

export async function updateBookingByEmployee(params: {
  booking: Booking;
  actor: UserProfile;
  nextStatus?: BookingStatus;
  mechanic?: Mechanic | null;
  note?: string;
  markCashPaid?: boolean;
}) {
  const now = new Date().toISOString();

  if (
    params.nextStatus &&
    params.nextStatus !== params.booking.status &&
    !isValidEmployeeTransition(params.booking.status, params.nextStatus)
  ) {
    throw new Error(
      `Invalid status transition from "${params.booking.status}" to "${params.nextStatus}".`
    );
  }

  const targetStatus = params.nextStatus || params.booking.status;
  const historyId = makeId('hist');
  const notifId = makeId('ntf');

  try {
    const batch = writeBatch(db);
    const updateFields: Record<string, unknown> = {
      updatedAt: now,
    };
    if (params.nextStatus) {
      updateFields.status = params.nextStatus;
    }
    if (params.mechanic) {
      updateFields.mechanicId = params.mechanic.id;
      updateFields.mechanicUid = params.mechanic.uid || '';
      updateFields.mechanicName = params.mechanic.name;
    }
    if (params.note !== undefined) {
      updateFields.notes = params.note;
    }
    if (params.markCashPaid && params.booking.paymentMethod === 'cash') {
      updateFields.paymentStatus = 'paid';
    }

    batch.update(doc(db, 'bookings', params.booking.id), updateFields);

    batch.set(doc(db, 'bookings', params.booking.id, 'statusHistory', historyId), {
      id: historyId,
      bookingId: params.booking.id,
      status: targetStatus,
      note:
        params.note ||
        (params.markCashPaid
          ? `Workshop cash payment collected (${formatOMR(params.booking.totalAmount)}) · Status: ${targetStatus}`
          : `Status updated to ${targetStatus}`),
      changedBy: params.actor.uid,
      changedByName: params.actor.displayName,
      changedByRole: params.actor.role,
      createdAt: now,
    });

    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientId: params.booking.customerId,
      channel: 'user',
      type: targetStatus === 'Completed' ? 'service_completed' : 'service_progress',
      title: `${params.booking.reference}: ${targetStatus}`,
      message: `${params.booking.serviceName || 'Your vehicle service'} is now ${targetStatus}.`,
      bookingId: params.booking.id,
      read: false,
      createdAt: now,
    });

    await batch.commit();

    if (params.booking.customerEmail) {
      void dispatchEmailNotification({
        to: params.booking.customerEmail,
        subject: `DreamonX Update (${params.booking.reference}): ${targetStatus}`,
        text: `Your service ${params.booking.serviceName} (${params.booking.reference}) status is now: ${targetStatus}.`,
      });
    }

    await logActivity({
      actorId: params.actor.uid,
      actorEmail: params.actor.email,
      actorRole: params.actor.role,
      action: `Updated booking ${params.booking.reference} to ${targetStatus}`,
      targetType: 'booking',
      targetId: params.booking.id,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${params.booking.id}`);
  }
}

export async function markCashBookingPaidByEmployee(params: {
  booking: Booking;
  actor: UserProfile;
}) {
  if (params.booking.paymentMethod !== 'cash') {
    throw new Error('Only Cash / Card at Workshop bookings can be settled by staff here.');
  }
  const now = new Date().toISOString();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', params.booking.id), {
      paymentStatus: 'paid',
      updatedAt: now,
    });

    try {
      const paySnap = await getDocs(
        query(
          collection(db, 'payments'),
          where('bookingId', '==', params.booking.id),
          where('mechanicUid', '==', params.actor.uid)
        )
      );
      for (const pDoc of paySnap.docs) {
        batch.update(doc(db, 'payments', pDoc.id), {
          status: 'paid',
          updatedAt: now,
        });
      }
    } catch {
      // Legacy payment record without mechanicUid; booking paymentStatus is still updated
    }

    const notifId = makeId('ntf');
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientId: params.booking.customerId,
      channel: 'user',
      type: 'payment_update',
      title: `Payment Settled: ${params.booking.reference}`,
      message: `Workshop payment of ${formatOMR(params.booking.totalAmount)} has been confirmed as paid.`,
      bookingId: params.booking.id,
      read: false,
      createdAt: now,
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${params.booking.id}`);
  }
}

export async function getBookingStatusHistory(bookingId: string): Promise<BookingStatusHistory[]> {
  try {
    const snap = await getDocs(collection(db, 'bookings', bookingId, 'statusHistory'));
    return snap.docs
      .map((d) => d.data() as BookingStatusHistory)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `bookings/${bookingId}/statusHistory`);
  }
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export async function submitServiceReview(params: {
  booking: Booking;
  customer: UserProfile;
  rating: number;
  comment: string;
}) {
  const now = new Date().toISOString();
  const id = makeId('rev');
  const review: ReviewItem = {
    id,
    bookingId: params.booking.id,
    serviceId: params.booking.serviceId,
    serviceName: params.booking.serviceName || 'Automotive Service',
    customerId: params.customer.uid,
    customerName: params.customer.displayName,
    rating: params.rating,
    comment: params.comment.trim(),
    status: 'published',
    createdAt: now,
    updatedAt: now,
  };
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'reviews', id), review);
    batch.update(doc(db, 'bookings', params.booking.id), {
      reviewed: true,
      updatedAt: now,
    });
    await batch.commit();
    return review;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function markNotificationRead(notificationId: string) {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(items: NotificationItem[]) {
  const unread = items.filter((n) => !n.read);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of unread) {
      batch.update(doc(db, 'notifications', item.id), { read: true });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications');
  }
}

// ---------------------------------------------------------------------------
// Contact Form & Support
// ---------------------------------------------------------------------------

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<ContactMessage> {
  const id = makeId('msg');
  const now = new Date().toISOString();
  const record: ContactMessage = cleanPayload<ContactMessage>({
    id,
    name: payload.name.trim(),
    email: payload.email.trim(),
    phone: payload.phone?.trim() || undefined,
    subject: payload.subject.trim(),
    message: payload.message.trim(),
    status: 'new',
    createdAt: now,
  });

  try {
    await setDoc(doc(db, 'contactMessages', id), record);
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Employee Shift & Availability + Slots + Customer Profile
// ---------------------------------------------------------------------------

export async function updateEmployeeSchedule(
  mechanic: Mechanic,
  fields: {
    available: boolean;
    workingDays?: number[];
    shiftStart?: string;
    shiftEnd?: string;
  }
) {
  try {
    await updateDoc(
      doc(db, 'mechanics', mechanic.id),
      cleanPayload({
        available: fields.available,
        workingDays: fields.workingDays,
        shiftStart: fields.shiftStart,
        shiftEnd: fields.shiftEnd,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `mechanics/${mechanic.id}`);
  }
}

export async function fetchSlotsForDateAndLocation(
  locationId: string,
  date: string
): Promise<SlotReservation[]> {
  try {
    const q = query(
      collection(db, 'slotReservations'),
      where('locationId', '==', locationId),
      where('date', '==', date)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SlotReservation);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'slotReservations');
  }
}

export async function toggleSavedService(user: UserProfile, serviceId: string): Promise<string[]> {
  const existing = user.savedServiceIds || [];
  const next = existing.includes(serviceId)
    ? existing.filter((id) => id !== serviceId)
    : [...existing, serviceId];
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      savedServiceIds: next,
      updatedAt: new Date().toISOString(),
    });
    return next;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }
}

export async function updateCustomerProfile(
  uid: string,
  fields: {
    displayName: string;
    phone?: string;
    address?: string;
    photoUrl?: string;
    emailNotifications?: boolean;
  }
) {
  try {
    await updateDoc(
      doc(db, 'users', uid),
      cleanPayload({
        ...fields,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchEmployeeAssignedBookings(uid: string): Promise<Booking[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), where('mechanicUid', '==', uid)));
    return snap.docs
      .map((d) => d.data() as Booking)
      .sort((a, b) => a.date.localeCompare(b.date) || a.timeSlot.localeCompare(b.timeSlot));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function fetchVehicleByIdForEmployee(vehicleId: string): Promise<Vehicle | null> {
  try {
    const snap = await getDocs(query(collection(db, 'vehicles'), where('id', '==', vehicleId)));
    if (snap.empty) return null;
    return snap.docs[0].data() as Vehicle;
  } catch {
    return null;
  }
}
