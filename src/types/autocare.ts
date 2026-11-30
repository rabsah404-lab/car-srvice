export type UserRole = 'customer' | 'employee';

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Assigned'
  | 'Accepted'
  | 'Vehicle Received'
  | 'Inspection'
  | 'In Progress'
  | 'Waiting for Parts'
  | 'Completed'
  | 'Cancelled';

export type PaymentMethod = 'cash' | 'online';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type VehicleType = 'Sedan' | 'SUV' | 'Coupe' | 'Hatchback' | 'Truck' | 'EV' | 'Van';
export type FuelType = 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric' | 'Plug-in Hybrid';
export type TransmissionType = 'Automatic' | 'Manual' | 'Dual-Clutch' | 'Single-Speed EV';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  address?: string;
  photoUrl?: string;
  role: UserRole;
  savedServiceIds?: string[];
  emailNotifications?: boolean;
  accountStatus: 'active' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  slug?: string;
  category: string;
  description: string;
  includedChecks?: string[];
  price: number;
  currency?: 'OMR';
  durationMins: number;
  imageUrl?: string;
  available: boolean;
  popularityScore?: number;
  warrantyMonths?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServicePackage {
  id: string;
  name: string;
  audience?: string;
  description?: string;
  billingCycle: 'one-time' | 'quarterly' | 'annual';
  price: number;
  currency?: 'OMR';
  savingsPercent?: number;
  includedServiceIds?: string[];
  highlights?: string[];
  active: boolean;
  updatedAt: string;
}

export interface WorkshopLocation {
  id: string;
  name: string;
  address: string;
  city?: string;
  phone?: string;
  email?: string;
  lat: number;
  lng: number;
  openHour: number;
  closeHour: number;
  closedDays?: number[]; // 0 = Sun ... 5 = Fri ... 6 = Sat
  capacityPerSlot: number;
  active: boolean;
}

export interface Mechanic {
  id: string;
  uid?: string;
  name: string;
  title: string;
  bio?: string;
  photoUrl?: string;
  locationId: string;
  specialties: string[];
  yearsExperience?: number;
  rating?: number;
  available: boolean;
  workingDays?: number[];
  shiftStart?: string;
  shiftEnd?: string;
  updatedAt: string;
}

export interface Vehicle {
  id: string;
  ownerId: string;
  brand: string;
  model: string;
  year: number;
  registrationNumber: string;
  vehicleType: VehicleType;
  fuelType: FuelType;
  transmission: TransmissionType;
  color?: string;
  mileage: number;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  reference: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  vehicleId: string;
  vehicleSummary?: string;
  serviceId: string;
  serviceName?: string;
  serviceDurationMins?: number;
  locationId: string;
  locationName?: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:MM
  mechanicId?: string;
  mechanicUid?: string;
  mechanicName?: string;
  notes?: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus | 'requires_configuration';
  currency?: 'OMR';
  subtotal?: number;
  discountAmount?: number;
  couponCode?: string;
  totalAmount: number;
  slotLockKey: string;
  reviewed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingStatusHistory {
  id: string;
  bookingId: string;
  status: string;
  note?: string;
  changedBy: string;
  changedByName?: string;
  changedByRole: string;
  createdAt: string;
}

export interface SlotReservation {
  lockKey: string;
  bookingId: string;
  customerId: string;
  locationId: string;
  date: string;
  timeSlot: string;
  durationMins: number;
  bayIndex: number;
  mechanicId?: string;
  status: 'active' | 'cancelled';
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  bookingReference?: string;
  invoiceNumber: string;
  customerId: string;
  customerName?: string;
  mechanicUid?: string;
  amount: number;
  currency?: string;
  method: PaymentMethod;
  status: PaymentStatus | 'requires_configuration';
  providerIntentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  channel: 'user' | 'employee' | 'admin';
  type: string;
  title: string;
  message: string;
  bookingId?: string;
  read: boolean;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  bookingId: string;
  serviceId: string;
  serviceName?: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  status: 'published' | 'hidden';
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description?: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minSpend: number;
  currency?: 'OMR';
  active: boolean;
  expiresAt?: string;
}

export interface MaintenanceReminder {
  id: string;
  vehicleId: string;
  vehicleSummary?: string;
  customerId: string;
  title: string;
  dueDate?: string;
  dueMileage?: number;
  priority: 'routine' | 'upcoming' | 'urgent';
  completed: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'in_review' | 'resolved';
  adminNotes?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
  createdAt: string;
}

export interface WorkshopSettings {
  businessName: string;
  tagline?: string;
  country?: string;
  currency?: 'OMR';
  timezone?: string;
  supportEmail: string;
  supportPhone: string;
  cancellationWindowHours: number;
  allowMechanicSelection: boolean;
  businessHoursSummary?: string;
  updatedAt: string;
}

export interface PaymentConfigStatus {
  onlinePaymentsConfigured: boolean;
  provider: 'stripe' | 'thawani' | 'none';
  currency: 'OMR';
  cashOnServiceAvailable: boolean;
  emailProviderConfigured: boolean;
  missingEnvVars?: string[];
}
