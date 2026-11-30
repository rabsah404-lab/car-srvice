import {
  BookingStatus,
  Coupon,
  Mechanic,
  SlotReservation,
  WorkshopLocation,
} from '../types/autocare';
import { formatOMR, roundOMR } from './oman';

export interface TimeSlotAvailability {
  timeSlot: string;
  availableBays: number;
  totalBays: number;
  isAvailable: boolean;
  reason?: string;
  nextFreeBayIndex: number | null;
  availableMechanics: Mechanic[];
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function rangesOverlap(startA: number, durA: number, startB: number, durB: number): boolean {
  const endA = startA + durA;
  const endB = startB + durB;
  return startA < endB && startB < endA;
}

/**
 * Computes real-time slot availability from actual workshop hours, service duration,
 * workshop capacityPerSlot (bays), active slotReservations, and employee shift availability.
 */
export function computeAvailableTimeSlots(params: {
  location: WorkshopLocation;
  date: string;
  serviceDurationMins: number;
  reservations: SlotReservation[];
  mechanics: Mechanic[];
  selectedMechanicId?: string;
  slotIntervalMins?: number;
  now?: Date;
}): TimeSlotAvailability[] {
  const {
    location,
    date,
    serviceDurationMins,
    reservations,
    mechanics,
    selectedMechanicId,
    slotIntervalMins = 60,
    now = new Date(),
  } = params;

  if (!location.active) return [];

  const parsedDate = new Date(`${date}T12:00:00+04:00`);
  if (Number.isNaN(parsedDate.getTime())) return [];
  const dayOfWeek = parsedDate.getUTCDay();
  if (location.closedDays?.includes(dayOfWeek)) {
    return [];
  }

  const openMins = location.openHour * 60;
  const closeMins = location.closeHour * 60;
  const activeReservations = reservations.filter(
    (r) => r.status === 'active' && r.locationId === location.id && r.date === date
  );

  const locationMechanics = mechanics.filter(
    (m) =>
      m.locationId === location.id &&
      m.available &&
      (!m.workingDays || m.workingDays.length === 0 || m.workingDays.includes(dayOfWeek))
  );

  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const slots: TimeSlotAvailability[] = [];

  for (let start = openMins; start + serviceDurationMins <= closeMins; start += slotIntervalMins) {
    const timeSlot = minutesToTime(start);

    // Prevent booking past slots on the current day (require 30-min buffer)
    if (date < todayStr || (date === todayStr && start <= currentMins + 30)) {
      slots.push({
        timeSlot,
        availableBays: 0,
        totalBays: location.capacityPerSlot,
        isAvailable: false,
        reason: 'Past cutoff time',
        nextFreeBayIndex: null,
        availableMechanics: [],
      });
      continue;
    }

    const overlapping = activeReservations.filter((res) =>
      rangesOverlap(start, serviceDurationMins, timeToMinutes(res.timeSlot), res.durationMins)
    );

    const occupiedBays = new Set<number>(overlapping.map((o) => o.bayIndex));
    let nextFreeBayIndex: number | null = null;
    for (let bay = 1; bay <= location.capacityPerSlot; bay++) {
      if (!occupiedBays.has(bay)) {
        nextFreeBayIndex = bay;
        break;
      }
    }

    const busyMechanicIds = new Set(
      overlapping.map((o) => o.mechanicId).filter((id): id is string => Boolean(id))
    );

    const freeMechanics = locationMechanics.filter((mech) => {
      if (busyMechanicIds.has(mech.id)) return false;
      if (mech.shiftStart && start < timeToMinutes(mech.shiftStart)) return false;
      if (mech.shiftEnd && start + serviceDurationMins > timeToMinutes(mech.shiftEnd)) return false;
      return true;
    });

    const availableBays = Math.max(0, location.capacityPerSlot - occupiedBays.size);

    let isAvailable = availableBays > 0 && nextFreeBayIndex !== null;
    let reason: string | undefined;

    if (!isAvailable) {
      reason = 'All service bays reserved';
    } else if (selectedMechanicId && selectedMechanicId !== 'auto') {
      const targetFree = freeMechanics.some((m) => m.id === selectedMechanicId);
      if (!targetFree) {
        isAvailable = false;
        reason = 'Selected technician unavailable';
      }
    }

    slots.push({
      timeSlot,
      availableBays,
      totalBays: location.capacityPerSlot,
      isAvailable,
      reason,
      nextFreeBayIndex,
      availableMechanics: freeMechanics,
    });
  }

  return slots;
}

export function buildSlotLockKey(
  locationId: string,
  date: string,
  timeSlot: string,
  bayIndex: number
): string {
  const safeLoc = locationId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeDate = date.replace(/[^0-9]/g, '');
  const safeSlot = timeSlot.replace(/[^0-9]/g, '');
  return `lock_${safeLoc}_${safeDate}_${safeSlot}_bay${bayIndex}`;
}

export function calculateBookingPricing(params: {
  subtotal: number;
  coupon?: Coupon | null;
}): {
  subtotal: number;
  couponDiscount: number;
  totalAmount: number;
  couponError?: string;
} {
  const subtotal = Math.max(0, roundOMR(params.subtotal));
  let couponDiscount = 0;
  let couponError: string | undefined;

  if (params.coupon) {
    if (!params.coupon.active) {
      couponError = 'This promo code is no longer active.';
    } else if (subtotal < params.coupon.minSpend) {
      couponError = `Minimum spend of ${formatOMR(params.coupon.minSpend)} required for this offer.`;
    } else if (params.coupon.expiresAt && new Date(params.coupon.expiresAt) < new Date()) {
      couponError = 'This promo code has expired.';
    } else if (params.coupon.discountType === 'percent') {
      couponDiscount = Math.min(subtotal, roundOMR((subtotal * params.coupon.discountValue) / 100));
    } else {
      couponDiscount = Math.min(subtotal, roundOMR(params.coupon.discountValue));
    }
  }

  const totalAmount = Math.max(0, roundOMR(subtotal - couponDiscount));

  return {
    subtotal,
    couponDiscount,
    totalAmount,
    couponError,
  };
}

export const EMPLOYEE_WORKFLOW_STEPS: BookingStatus[] = [
  'Assigned',
  'Accepted',
  'Vehicle Received',
  'Inspection',
  'In Progress',
  'Waiting for Parts',
  'Completed',
];

export const MECHANIC_WORKFLOW_STEPS = EMPLOYEE_WORKFLOW_STEPS;

export const ALLOWED_EMPLOYEE_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  Pending: ['Confirmed', 'Assigned', 'Accepted'],
  Confirmed: ['Assigned', 'Accepted'],
  Assigned: ['Accepted', 'Vehicle Received'],
  Accepted: ['Vehicle Received', 'Inspection'],
  'Vehicle Received': ['Inspection', 'In Progress'],
  Inspection: ['In Progress', 'Waiting for Parts', 'Completed'],
  'In Progress': ['Waiting for Parts', 'Completed'],
  'Waiting for Parts': ['In Progress', 'Completed'],
  Completed: [],
  Cancelled: [],
};

export const ALLOWED_MECHANIC_TRANSITIONS = ALLOWED_EMPLOYEE_TRANSITIONS;

export function isValidEmployeeTransition(current: BookingStatus, next: BookingStatus): boolean {
  return ALLOWED_EMPLOYEE_TRANSITIONS[current]?.includes(next) ?? false;
}

export const isValidMechanicTransition = isValidEmployeeTransition;

export function canCustomerCancelBooking(
  date: string,
  timeSlot: string,
  status: BookingStatus,
  cancellationWindowHours: number,
  now = new Date()
): { allowed: boolean; reason?: string } {
  if (status === 'Completed' || status === 'Cancelled') {
    return { allowed: false, reason: `Booking is already ${status.toLowerCase()}.` };
  }
  if (status === 'In Progress' || status === 'Vehicle Received' || status === 'Inspection') {
    return { allowed: false, reason: 'Vehicle is already checked into the workshop bay.' };
  }
  const appt = new Date(`${date}T${timeSlot}:00+04:00`);
  if (Number.isNaN(appt.getTime())) {
    return { allowed: false, reason: 'Invalid appointment timestamp.' };
  }
  const hoursRemaining = (appt.getTime() - now.getTime()) / (1000 * 60 * 60);
  if (hoursRemaining < cancellationWindowHours) {
    return {
      allowed: false,
      reason: `Cancellations require at least ${cancellationWindowHours} hours notice before appointment time.`,
    };
  }
  return { allowed: true };
}

export function generateBookingReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DMX-${suffix}`;
}

export function generateInvoiceNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `INV-${y}${m}-${rand}`;
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number | boolean | undefined)[][]) {
  const escape = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
