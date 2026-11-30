import { describe, expect, it } from 'vitest';
import {
  buildSlotLockKey,
  calculateBookingPricing,
  canCustomerCancelBooking,
  computeAvailableTimeSlots,
  generateBookingReference,
  isValidEmployeeTransition,
  rangesOverlap,
} from '../bookingEngine';
import { formatOMR, getNextOmanBusinessIso } from '../oman';
import { Coupon, Mechanic, SlotReservation, WorkshopLocation } from '../../types/autocare';

const sampleOmanLocation: WorkshopLocation = {
  id: 'loc-muscat-khuwair',
  name: 'DreamonX Muscat — Al Khuwair',
  address: 'Al Khuwair, Muscat, Oman',
  city: 'Muscat',
  lat: 23.5914,
  lng: 58.4201,
  openHour: 8,
  closeHour: 18,
  closedDays: [5], // Friday closed in Oman
  capacityPerSlot: 2,
  active: true,
};

const sampleEmployees: Mechanic[] = [
  {
    id: 'mech-1',
    name: 'Tariq Al-Harthy',
    title: 'Master Technician',
    locationId: 'loc-muscat-khuwair',
    specialties: ['Diagnostics'],
    available: true,
    workingDays: [0, 1, 2, 3, 4, 6],
    shiftStart: '08:00',
    shiftEnd: '18:00',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'mech-2',
    name: 'Nadia Al-Balushi',
    title: 'Brake Specialist',
    locationId: 'loc-muscat-khuwair',
    specialties: ['Brakes'],
    available: true,
    workingDays: [0, 1, 2, 3, 4, 6],
    shiftStart: '09:00',
    shiftEnd: '18:00',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

describe('bookingEngine (DreamonX Oman)', () => {
  it('detects overlapping intervals accurately', () => {
    expect(rangesOverlap(600, 90, 660, 60)).toBe(true);
    expect(rangesOverlap(600, 60, 660, 60)).toBe(false);
  });

  it('prevents double-booking when all workshop bays are saturated by overlapping jobs', () => {
    const reservations: SlotReservation[] = [
      {
        lockKey: 'lock_loc-muscat-khuwair_20300515_0900_bay1',
        bookingId: 'bkg-1',
        customerId: 'cust-1',
        locationId: 'loc-muscat-khuwair',
        date: '2030-05-15',
        timeSlot: '09:00',
        durationMins: 120,
        bayIndex: 1,
        mechanicId: 'mech-1',
        status: 'active',
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        lockKey: 'lock_loc-muscat-khuwair_20300515_1000_bay2',
        bookingId: 'bkg-2',
        customerId: 'cust-2',
        locationId: 'loc-muscat-khuwair',
        date: '2030-05-15',
        timeSlot: '10:00',
        durationMins: 60,
        bayIndex: 2,
        mechanicId: 'mech-2',
        status: 'active',
        createdAt: '2026-01-01T00:00:00Z',
      },
    ];

    const slots = computeAvailableTimeSlots({
      location: sampleOmanLocation,
      date: '2030-05-15', // Wednesday
      serviceDurationMins: 60,
      reservations,
      mechanics: sampleEmployees,
      now: new Date('2030-05-01T08:00:00+04:00'),
    });

    const slot0900 = slots.find((s) => s.timeSlot === '09:00');
    const slot1000 = slots.find((s) => s.timeSlot === '10:00');
    const slot1100 = slots.find((s) => s.timeSlot === '11:00');

    expect(slot0900?.isAvailable).toBe(true);
    expect(slot0900?.availableBays).toBe(1);
    expect(slot0900?.nextFreeBayIndex).toBe(2);

    expect(slot1000?.isAvailable).toBe(false);
    expect(slot1000?.availableBays).toBe(0);
    expect(slot1000?.nextFreeBayIndex).toBeNull();

    expect(slot1100?.isAvailable).toBe(true);
    expect(slot1100?.availableBays).toBe(2);
  });

  it('returns empty slots on Friday (Oman closed day) and skips Friday in next business date', () => {
    const fridaySlots = computeAvailableTimeSlots({
      location: sampleOmanLocation,
      date: '2030-05-17', // Friday
      serviceDurationMins: 60,
      reservations: [],
      mechanics: sampleEmployees,
      now: new Date('2030-05-01T08:00:00+04:00'),
    });
    expect(fridaySlots).toHaveLength(0);

    // Thursday May 16 -> skips Friday May 17 -> Saturday May 18
    const nextBiz = getNextOmanBusinessIso(new Date('2030-05-16T10:00:00+04:00'));
    expect(nextBiz).toBe('2030-05-18');
  });

  it('builds deterministic lock keys and DreamonX booking references', () => {
    expect(buildSlotLockKey('loc-muscat-khuwair', '2030-05-15', '10:00', 2)).toBe(
      'lock_loc-muscat-khuwair_20300515_1000_bay2'
    );
    expect(generateBookingReference()).toMatch(/^DMX-[A-Z0-9]{6}$/);
  });

  it('calculates OMR promo discounts with 3-decimal baisa precision without loyalty', () => {
    const coupon: Coupon = {
      id: 'cpn-1',
      code: 'WELCOME15',
      title: '15% Off',
      discountType: 'percent',
      discountValue: 15,
      minSpend: 20,
      currency: 'OMR',
      active: true,
    };

    const result = calculateBookingPricing({
      subtotal: 48.0,
      coupon,
    });

    expect(result.couponDiscount).toBe(7.2);
    expect(result.totalAmount).toBe(40.8);
    expect(formatOMR(result.totalAmount)).toBe('40.800 OMR');
    expect(result.couponError).toBeUndefined();
  });

  it('enforces minimum OMR spend and inactive coupon rules', () => {
    const coupon: Coupon = {
      id: 'cpn-2',
      code: 'BRAKE15',
      title: '15 OMR Off',
      discountType: 'fixed',
      discountValue: 15,
      minSpend: 55,
      currency: 'OMR',
      active: true,
    };
    const result = calculateBookingPricing({ subtotal: 35, coupon });
    expect(result.couponDiscount).toBe(0);
    expect(result.couponError).toContain('55.000 OMR');
  });

  it('enforces cancellation window hours in Muscat time and workshop check-in guard', () => {
    const now = new Date('2030-05-15T10:00:00+04:00');
    expect(canCustomerCancelBooking('2030-05-15', '18:00', 'Confirmed', 6, now).allowed).toBe(true);
    expect(canCustomerCancelBooking('2030-05-15', '12:00', 'Confirmed', 6, now).allowed).toBe(false);
    expect(canCustomerCancelBooking('2030-05-16', '12:00', 'In Progress', 6, now).allowed).toBe(false);
  });

  it('enforces valid 7-stage employee status transitions', () => {
    expect(isValidEmployeeTransition('Assigned', 'Accepted')).toBe(true);
    expect(isValidEmployeeTransition('Inspection', 'In Progress')).toBe(true);
    expect(isValidEmployeeTransition('Completed', 'Pending')).toBe(false);
    expect(isValidEmployeeTransition('Cancelled', 'In Progress')).toBe(false);
  });
});
