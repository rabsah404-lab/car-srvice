import { describe, expect, it } from 'vitest';
import {
  contactSchema,
  couponFormSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  reviewSchema,
  serviceFormSchema,
  vehicleSchema,
} from '../validation';

describe('Zod validation schemas (Oman)', () => {
  it('validates and rejects malformed vehicle payloads', () => {
    const ok = vehicleSchema.safeParse({
      brand: 'Toyota',
      model: 'Land Cruiser',
      year: 2024,
      registrationNumber: '4821 MS',
      vehicleType: 'SUV',
      fuelType: 'Petrol',
      transmission: 'Automatic',
      mileage: 18400,
    });
    expect(ok.success).toBe(true);

    const badYear = vehicleSchema.safeParse({
      brand: 'Toyota',
      model: 'Land Cruiser',
      year: 1899,
      registrationNumber: '4821 MS',
      vehicleType: 'SUV',
      fuelType: 'Petrol',
      transmission: 'Automatic',
      mileage: 18400,
    });
    expect(badYear.success).toBe(false);
  });

  it('enforces rating boundaries on customer reviews', () => {
    expect(reviewSchema.safeParse({ rating: 5, comment: 'Flawless alignment work.' }).success).toBe(true);
    expect(reviewSchema.safeParse({ rating: 6, comment: 'Too high' }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 4, comment: 'ok' }).success).toBe(false);
  });

  it('enforces Omani +968 phone format across customer forms', () => {
    expect(
      registerSchema.safeParse({
        displayName: 'Salim Al-Harthy',
        email: 'salim@example.om',
        password: 'StrongPassword123',
        phone: '+968 9123 4567',
      }).success
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        displayName: 'Salim Al-Harthy',
        email: 'salim@example.om',
        password: 'StrongPassword123',
        phone: '+1 415 555 0199', // Non-Omani number rejected
      }).success
    ).toBe(false);

    expect(
      profileUpdateSchema.safeParse({
        displayName: 'Salim Al-Harthy',
        phone: '92345678',
        address: 'Muscat, Oman',
        emailNotifications: true,
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({ email: 'driver@example.om', password: 'secret12' }).success
    ).toBe(true);
  });

  it('normalizes coupon codes to uppercase and validates service duration', () => {
    const coupon = couponFormSchema.parse({
      code: 'muscat15',
      title: 'Muscat Special',
      discountType: 'percent',
      discountValue: 15,
      minSpend: 20,
      active: true,
    });
    expect(coupon.code).toBe('MUSCAT15');

    expect(
      serviceFormSchema.safeParse({
        name: 'Engine Diagnostics',
        category: 'Diagnostics',
        description: 'Full OBD-II live telemetry scan.',
        price: 35.0,
        durationMins: 5, // Below 15 min minimum
        available: true,
      }).success
    ).toBe(false);

    expect(
      contactSchema.safeParse({
        name: 'Khalid',
        email: 'khalid@example.om',
        phone: '+968 7123 4567',
        subject: 'Fleet Inquiry',
        message: 'Need monthly diagnostics for 6 vans in Sohar.',
      }).success
    ).toBe(true);
  });
});
