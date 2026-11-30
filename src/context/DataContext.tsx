import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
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
  Booking,
  Coupon,
  MaintenanceReminder,
  Mechanic,
  NotificationItem,
  PaymentConfigStatus,
  PaymentRecord,
  ReviewItem,
  ServiceItem,
  ServicePackage,
  Vehicle,
  WorkshopLocation,
  WorkshopSettings,
} from '../types/autocare';
import { useAuth } from './AuthContext';

interface DataContextValue {
  services: ServiceItem[];
  packages: ServicePackage[];
  locations: WorkshopLocation[];
  mechanics: Mechanic[];
  coupons: Coupon[];
  reviews: ReviewItem[];
  settings: WorkshopSettings;
  catalogFromDb: boolean;
  vehicles: Vehicle[];
  bookings: Booking[];
  payments: PaymentRecord[];
  notifications: NotificationItem[];
  reminders: MaintenanceReminder[];
  paymentConfig: PaymentConfigStatus;
  loadingData: boolean;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { profile, authReady } = useAuth();

  const [dbServices, setDbServices] = useState<ServiceItem[]>([]);
  const [dbPackages, setDbPackages] = useState<ServicePackage[]>([]);
  const [dbLocations, setDbLocations] = useState<WorkshopLocation[]>([]);
  const [dbMechanics, setDbMechanics] = useState<Mechanic[]>([]);
  const [dbCoupons, setDbCoupons] = useState<Coupon[]>([]);
  const [dbSettings, setDbSettings] = useState<WorkshopSettings | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [reminders, setReminders] = useState<MaintenanceReminder[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigStatus>({
    onlinePaymentsConfigured: false,
    provider: 'none',
    currency: 'OMR',
    cashOnServiceAvailable: true,
    emailProviderConfigured: false,
  });

  useEffect(() => {
    void testConnection();
    fetch('/api/payments/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setPaymentConfig(data as PaymentConfigStatus);
      })
      .catch(() => {
        // Keep safe defaults
      });
  }, []);

  // Public catalog listeners
  useEffect(() => {
    const unsubs = [
      onSnapshot(
        collection(db, 'services'),
        (snap) => {
          setDbServices(snap.docs.map((d) => normalizeServiceForOman(d.data() as ServiceItem)));
          setLoadingData(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'services')
      ),
      onSnapshot(
        collection(db, 'packages'),
        (snap) => setDbPackages(snap.docs.map((d) => normalizePackageForOman(d.data() as ServicePackage))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'packages')
      ),
      onSnapshot(
        collection(db, 'locations'),
        (snap) => setDbLocations(snap.docs.map((d) => normalizeLocationForOman(d.data() as WorkshopLocation))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'locations')
      ),
      onSnapshot(
        collection(db, 'mechanics'),
        (snap) => setDbMechanics(snap.docs.map((d) => normalizeMechanicForOman(d.data() as Mechanic))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'mechanics')
      ),
      onSnapshot(
        collection(db, 'coupons'),
        (snap) => setDbCoupons(snap.docs.map((d) => normalizeCouponForOman(d.data() as Coupon))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'coupons')
      ),
      onSnapshot(
        doc(db, 'settings', 'workshop'),
        (snap) => {
          if (snap.exists()) {
            setDbSettings(normalizeSettingsForOman(snap.data() as WorkshopSettings));
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/workshop')
      ),
      onSnapshot(
        query(collection(db, 'reviews'), where('status', '==', 'published')),
        (snap) =>
          setReviews(
            snap.docs
              .map((d) => d.data() as ReviewItem)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, []);

  // Authenticated user-scoped listeners (Customer vs Employee)
  useEffect(() => {
    if (!authReady || !profile) {
      setVehicles([]);
      setBookings([]);
      setPayments([]);
      setNotifications([]);
      setReminders([]);
      return;
    }

    const uid = profile.uid;
    const isEmployee = profile.role === 'employee';

    const bookingsQuery = isEmployee
      ? query(collection(db, 'bookings'), where('mechanicUid', '==', uid))
      : query(collection(db, 'bookings'), where('customerId', '==', uid));

    const vehiclesQuery = query(collection(db, 'vehicles'), where('ownerId', '==', uid));

    const paymentsQuery = query(collection(db, 'payments'), where('customerId', '==', uid));

    const notifQuery = query(collection(db, 'notifications'), where('recipientId', '==', uid));

    const remindersQuery = query(
      collection(db, 'maintenanceReminders'),
      where('customerId', '==', uid)
    );

    const unsubs = [
      onSnapshot(
        bookingsQuery,
        (snap) =>
          setBookings(
            snap.docs
              .map((d) => d.data() as Booking)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
      ),
      onSnapshot(
        vehiclesQuery,
        (snap) =>
          setVehicles(
            snap.docs
              .map((d) => d.data() as Vehicle)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'vehicles')
      ),
      onSnapshot(
        paymentsQuery,
        (snap) =>
          setPayments(
            snap.docs
              .map((d) => d.data() as PaymentRecord)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
      ),
      onSnapshot(
        notifQuery,
        (snap) =>
          setNotifications(
            snap.docs
              .map((d) => d.data() as NotificationItem)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      ),
      onSnapshot(
        remindersQuery,
        (snap) => setReminders(snap.docs.map((d) => d.data() as MaintenanceReminder)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'maintenanceReminders')
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, [authReady, profile?.uid, profile?.role]);

  const catalogFromDb = dbServices.length > 0;
  const services = dbServices.length > 0 ? dbServices : DEFAULT_SERVICES;
  const packages = dbPackages.length > 0 ? dbPackages : DEFAULT_PACKAGES;
  const locations = dbLocations.length > 0 ? dbLocations : DEFAULT_LOCATIONS;
  const mechanics = dbMechanics.length > 0 ? dbMechanics : DEFAULT_MECHANICS;
  const coupons = dbCoupons.length > 0 ? dbCoupons : DEFAULT_COUPONS;
  const settings = dbSettings || DEFAULT_SETTINGS;

  return (
    <DataContext.Provider
      value={{
        services,
        packages,
        locations,
        mechanics,
        coupons,
        reviews,
        settings,
        catalogFromDb,
        vehicles,
        bookings,
        payments,
        notifications,
        reminders,
        paymentConfig,
        loadingData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
