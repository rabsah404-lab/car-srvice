import { z } from 'zod';
import { isValidOmanPhone } from './oman';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^\d{2}:\d{2}$/;

export const omanPhoneOptionalSchema = z
  .string()
  .trim()
  .max(32)
  .refine((val) => !val || isValidOmanPhone(val), {
    message: 'Enter a valid Oman phone number (e.g. +968 9123 4567)',
  })
  .optional();

export const vehicleSchema = z.object({
  brand: z.string().trim().min(1, 'Brand is required').max(64),
  model: z.string().trim().min(1, 'Model is required').max(64),
  year: z.number().int().min(1950, 'Enter year 1950 or later').max(2030, 'Enter a valid model year'),
  registrationNumber: z.string().trim().min(2, 'Plate / registration number is required').max(24),
  vehicleType: z.enum(['Sedan', 'SUV', 'Coupe', 'Hatchback', 'Truck', 'EV', 'Van']),
  fuelType: z.enum(['Petrol', 'Diesel', 'Hybrid', 'Electric', 'Plug-in Hybrid']),
  transmission: z.enum(['Automatic', 'Manual', 'Dual-Clutch', 'Single-Speed EV']),
  color: z.string().trim().max(40).optional(),
  mileage: z.number().min(0, 'Odometer cannot be negative').max(2000000),
  imageUrl: z.string().max(200000).optional(),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: omanPhoneOptionalSchema,
  address: z.string().trim().max(300).optional(),
  emailNotifications: z.boolean().optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(254),
  phone: omanPhoneOptionalSchema,
  subject: z.string().trim().min(2, 'Subject is required').max(160),
  message: z.string().trim().min(5, 'Please provide at least 5 characters').max(2000),
});

export const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().trim().min(5, 'Please share at least 5 characters').max(1000),
});

export const serviceFormSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(64),
  description: z.string().trim().min(5).max(2000),
  price: z.number().min(0).max(100000),
  durationMins: z.number().int().min(15).max(1440),
  warrantyMonths: z.number().int().min(0).max(120).optional(),
  available: z.boolean(),
});

export const couponFormSchema = z.object({
  code: z.string().trim().min(2).max(40).transform((s) => s.toUpperCase()),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(300).optional(),
  discountType: z.enum(['percent', 'fixed']),
  discountValue: z.number().positive().max(10000),
  minSpend: z.number().min(0).max(100000),
  active: z.boolean(),
  expiresAt: z.string().trim().max(40).optional(),
});

export const reminderFormSchema = z.object({
  vehicleId: z.string().min(1).max(128).regex(ID_PATTERN),
  title: z.string().trim().min(2, 'Reminder title is required').max(160),
  dueDate: z.string().trim().max(32).optional(),
  dueMileage: z.number().min(0).max(2000000).optional(),
  priority: z.enum(['routine', 'upcoming', 'urgent']),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(254),
  phone: omanPhoneOptionalSchema,
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}
