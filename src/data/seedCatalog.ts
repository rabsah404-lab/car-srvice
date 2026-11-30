import {
  Coupon,
  Mechanic,
  ServiceItem,
  ServicePackage,
  WorkshopLocation,
  WorkshopSettings,
} from '../types/autocare';

export const HERO_BAY_IMAGE = '/src/assets/images/hero_autocare_bay_1795274383584.webp';

// Unique service images (14 distinct optimized WebP assets)
export const IMG_SVC_GENERAL_MAINTENANCE = '/src/assets/images/svc_general_maintenance_1795276056875.webp';
export const IMG_SVC_OIL_CHANGE = '/src/assets/images/svc_oil_change_1795276056481.webp';
export const IMG_SVC_ENGINE_DIAGNOSTICS = '/src/assets/images/service_engine_diagnostics_1795274384518.webp';
export const IMG_SVC_BRAKE_REPAIR = '/src/assets/images/service_brake_wheel_1795274383510.webp';
export const IMG_SVC_TIRE_REPLACEMENT = '/src/assets/images/svc_tire_replacement_1795276056897.webp';
export const IMG_SVC_BATTERY_REPLACEMENT = '/src/assets/images/svc_battery_replacement_1795276055296.webp';
export const IMG_SVC_AC_REPAIR = '/src/assets/images/svc_ac_repair_1795276161205.webp';
export const IMG_SVC_CAR_WASHING = '/src/assets/images/svc_car_washing_1795276056397.webp';
export const IMG_SVC_INTERIOR_CLEANING = '/src/assets/images/svc_interior_cleaning_1795276056720.webp';
export const IMG_SVC_EXTERIOR_DETAILING = '/src/assets/images/service_detailing_wash_1795274383314.webp';
export const IMG_SVC_WHEEL_ALIGNMENT = '/src/assets/images/svc_wheel_alignment_1795276055872.webp';
export const IMG_SVC_TRANSMISSION_SERVICE = '/src/assets/images/svc_transmission_service_1795276057295.webp';
export const IMG_SVC_SUSPENSION_REPAIR = '/src/assets/images/svc_suspension_repair_1795276056198.webp';
export const IMG_SVC_FULL_INSPECTION = '/src/assets/images/svc_full_inspection_1795276058664.webp';

// Unique employee/technician portraits (4 distinct optimized WebP assets)
export const IMG_MECH_JOHN_DAVIS = '/src/assets/images/mechanic_lead_portrait_1795274383574.webp';
export const IMG_MECH_ELENA_ROSTOVA = '/src/assets/images/mech_elena_portrait_1795276057081.webp';
export const IMG_MECH_MARCUS_CHEN = '/src/assets/images/mech_marcus_portrait_1795276058469.webp';
export const IMG_MECH_SORA_TAKAHASHI = '/src/assets/images/mech_sora_portrait_1795276056053.webp';

const LEGACY_SHARED_IMAGES = new Set([
  '/src/assets/images/service_engine_diagnostics_1795274384518.jpg',
  '/src/assets/images/service_brake_wheel_1795274383510.jpg',
  '/src/assets/images/service_detailing_wash_1795274383314.jpg',
  IMG_SVC_ENGINE_DIAGNOSTICS,
  IMG_SVC_BRAKE_REPAIR,
  IMG_SVC_EXTERIOR_DETAILING,
]);

const nowIso = '2026-11-21T08:00:00.000Z';

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'svc-general-maintenance',
    name: 'General Car Maintenance',
    slug: 'general-car-maintenance',
    category: 'Maintenance',
    description:
      'Comprehensive factory-schedule servicing tailored for GCC heat covering fluid top-ups, filter replacements, belt inspection, and digital safety checks.',
    includedChecks: ['Coolant & fluid pressure check', 'Cabin & intake air filter check', 'Drive belt & hose scan', 'Road test verification'],
    price: 48.0,
    currency: 'OMR',
    durationMins: 90,
    imageUrl: IMG_SVC_GENERAL_MAINTENANCE,
    available: true,
    popularityScore: 98,
    warrantyMonths: 12,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-oil-change',
    name: 'Oil Change',
    slug: 'oil-change',
    category: 'Maintenance',
    description:
      'Full synthetic OEM-grade motor oil exchange formulated for high ambient temperatures with OEM filter replacement and underbody leak inspection.',
    includedChecks: ['Full synthetic OEM oil fill', 'OEM oil filter replacement', 'Drain plug torque seal', 'Service interval reset'],
    price: 24.0,
    currency: 'OMR',
    durationMins: 60,
    imageUrl: IMG_SVC_OIL_CHANGE,
    available: true,
    popularityScore: 99,
    warrantyMonths: 6,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-engine-diagnostics',
    name: 'Engine Diagnostics',
    slug: 'engine-diagnostics',
    category: 'Diagnostics',
    description:
      'Deep OBD-II and manufacturer-level ECU telemetry interrogation, oscilloscope sensor testing, and live fuel-trim analysis.',
    includedChecks: ['Full module fault code scan', 'Live fuel & ignition telemetry', 'Compression & vacuum test', 'Digital diagnostic dossier'],
    price: 35.0,
    currency: 'OMR',
    durationMins: 60,
    imageUrl: IMG_SVC_ENGINE_DIAGNOSTICS,
    available: true,
    popularityScore: 95,
    warrantyMonths: 12,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-brake-repair',
    name: 'Brake Repair',
    slug: 'brake-repair',
    category: 'Mechanical',
    description:
      'Precision ceramic brake pad replacement, rotor runout resurfacing or replacement, caliper slide lubrication, and hydraulic fluid bleed.',
    includedChecks: ['Pad & rotor thickness measurement', 'Caliper piston & slide servicing', 'DOT-4 moisture flush', 'Bedding-in road test'],
    price: 65.0,
    currency: 'OMR',
    durationMins: 120,
    imageUrl: IMG_SVC_BRAKE_REPAIR,
    available: true,
    popularityScore: 94,
    warrantyMonths: 24,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-tire-replacement',
    name: 'Tire Replacement',
    slug: 'tire-replacement',
    category: 'Wheels & Tires',
    description:
      'Touchless alloy-safe tire mounting, road-force laser balancing, TPMS sensor programming, and tread wear calibration.',
    includedChecks: ['Touchless rim mounting', 'Road-force laser balancing', 'TPMS valve & sensor sync', 'Nitrogen inflation option'],
    price: 42.0,
    currency: 'OMR',
    durationMins: 60,
    imageUrl: IMG_SVC_TIRE_REPLACEMENT,
    available: true,
    popularityScore: 91,
    warrantyMonths: 12,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-battery-replacement',
    name: 'Battery Replacement',
    slug: 'battery-replacement',
    category: 'Electrical',
    description:
      'Heat-resistant AGM & Lithium-Ion 12V battery load testing, OEM battery installation, BMS coding registration, and alternator ripple verification.',
    includedChecks: ['Cranking amps load test', 'Memory-safe power swap', 'BMS ECU battery registration', 'Alternator charging check'],
    price: 55.0,
    currency: 'OMR',
    durationMins: 60,
    imageUrl: IMG_SVC_BATTERY_REPLACEMENT,
    available: true,
    popularityScore: 88,
    warrantyMonths: 36,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-ac-repair',
    name: 'AC Repair & GCC Cooling',
    slug: 'ac-repair',
    category: 'Climate & Electrical',
    description:
      'Closed-loop R134a / R1234yf refrigerant recovery, UV micro-leak pressure testing, compressor diagnostics, and peak summer cabin cooling calibration.',
    includedChecks: ['Refrigerant evacuation & recharge', 'Ultrasonic & UV leak scan', 'Compressor & condenser check', 'Vent temperature calibration'],
    price: 45.0,
    currency: 'OMR',
    durationMins: 90,
    imageUrl: IMG_SVC_AC_REPAIR,
    available: true,
    popularityScore: 96,
    warrantyMonths: 12,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-car-washing',
    name: 'Car Washing',
    slug: 'car-washing',
    category: 'Detailing',
    description:
      'Two-bucket pH-neutral snow foam hand wash, deionized spot-free rinse, wheel barrel decontamination, and plush microfiber drying.',
    includedChecks: ['pH-neutral snow foam pre-wash', 'Deionized spot-free rinse', 'Wheel & caliper barrel clean', 'Hydrophobic tire satin dress'],
    price: 8.0,
    currency: 'OMR',
    durationMins: 60,
    imageUrl: IMG_SVC_CAR_WASHING,
    available: true,
    popularityScore: 92,
    warrantyMonths: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-interior-cleaning',
    name: 'Interior Cleaning',
    slug: 'interior-cleaning',
    category: 'Detailing',
    description:
      'Deep steam extraction for carpets and upholstery, matte leather conditioning, ozone cabin deodorizing, and switchgear precision brushing.',
    includedChecks: ['HEPA crevice extraction', 'Matte leather pH conditioning', 'Dry-vapor steam sanitization', 'Streak-free glass polish'],
    price: 28.0,
    currency: 'OMR',
    durationMins: 90,
    imageUrl: IMG_SVC_INTERIOR_CLEANING,
    available: true,
    popularityScore: 87,
    warrantyMonths: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-exterior-detailing',
    name: 'Exterior Detailing',
    slug: 'exterior-detailing',
    category: 'Detailing',
    description:
      'Clay-bar iron & desert-dust decontamination, single-stage paint gloss refinement, and UV-resistant SiO2 ceramic sealant protection.',
    includedChecks: ['Iron fallout & clay decontamination', 'Single-stage machine polish', '6-month UV ceramic coat', 'Trim & brightwork sealing'],
    price: 75.0,
    currency: 'OMR',
    durationMins: 180,
    imageUrl: IMG_SVC_EXTERIOR_DETAILING,
    available: true,
    popularityScore: 90,
    warrantyMonths: 6,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-wheel-alignment',
    name: 'Wheel Alignment',
    slug: 'wheel-alignment',
    category: 'Wheels & Tires',
    description:
      '4-wheel 3D optical laser alignment adjusting camber, caster, and toe to factory tolerances for highway stability.',
    includedChecks: ['3D optical target calibration', 'Camber, caster & toe adjustment', 'Steering angle sensor reset', 'Before & after spec printout'],
    price: 25.0,
    currency: 'OMR',
    durationMins: 60,
    imageUrl: IMG_SVC_WHEEL_ALIGNMENT,
    available: true,
    popularityScore: 89,
    warrantyMonths: 12,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-transmission-service',
    name: 'Transmission Service',
    slug: 'transmission-service',
    category: 'Mechanical',
    description:
      'Automatic, dual-clutch, and CVT fluid exchange with pan gasket & internal filter replacement and adaptive shift relearn.',
    includedChecks: ['OEM ATF/DCT fluid exchange', 'Pan filter & magnet clean', 'Mechatronic temperature check', 'Shift adaptation reset'],
    price: 85.0,
    currency: 'OMR',
    durationMins: 120,
    imageUrl: IMG_SVC_TRANSMISSION_SERVICE,
    available: true,
    popularityScore: 82,
    warrantyMonths: 24,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-suspension-repair',
    name: 'Suspension Repair',
    slug: 'suspension-repair',
    category: 'Mechanical',
    description:
      'Shock absorber, strut, control arm bushing, and air-spring diagnostics and replacement for composed ride and handling.',
    includedChecks: ['Ball joint & bushing pry test', 'Damper & air-strut inspection', 'Subframe torque verification', 'Ride-height calibration'],
    price: 95.0,
    currency: 'OMR',
    durationMins: 150,
    imageUrl: IMG_SVC_SUSPENSION_REPAIR,
    available: true,
    popularityScore: 80,
    warrantyMonths: 24,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'svc-full-vehicle-inspection',
    name: 'Full Vehicle Inspection',
    slug: 'full-vehicle-inspection',
    category: 'Diagnostics',
    description:
      '150-point pre-purchase and seasonal Oman highway safety inspection with bay photos, paint depth readings, and road test telemetry.',
    includedChecks: ['150-point mechanical checklist', 'Paint micrometer thickness check', 'Undercarriage & EV battery SOH', 'Digital inspection certificate'],
    price: 38.0,
    currency: 'OMR',
    durationMins: 90,
    imageUrl: IMG_SVC_FULL_INSPECTION,
    available: true,
    popularityScore: 93,
    warrantyMonths: 6,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

export const DEFAULT_PACKAGES: ServicePackage[] = [
  {
    id: 'pkg-essential-care',
    name: 'Essential Precision Care',
    audience: 'For daily drivers in Oman',
    description: 'Preventative maintenance bundle combining full synthetic oil servicing, 150-point safety inspection, and spot-free hand wash.',
    billingCycle: 'one-time',
    price: 59.0,
    currency: 'OMR',
    savingsPercent: 16,
    includedServiceIds: ['svc-oil-change', 'svc-full-vehicle-inspection', 'svc-car-washing'],
    highlights: ['Full synthetic OEM oil change', '150-point inspection report', 'Spot-free hand wash & vacuum'],
    active: true,
    updatedAt: nowIso,
  },
  {
    id: 'pkg-performance-chassis',
    name: 'Performance & Chassis Pack',
    audience: 'For SUVs & performance vehicles',
    description: 'Complete drivetrain, brake hydraulic, and 3D laser wheel alignment calibration engineered for highway precision.',
    billingCycle: 'quarterly',
    price: 105.0,
    currency: 'OMR',
    savingsPercent: 16,
    includedServiceIds: ['svc-brake-repair', 'svc-wheel-alignment', 'svc-engine-diagnostics'],
    highlights: ['Brake system service & bleed', '3D 4-wheel laser alignment', 'Full ECU telemetry scan'],
    active: true,
    updatedAt: nowIso,
  },
  {
    id: 'pkg-concierge-fleet',
    name: 'Executive Oman Concierge',
    audience: 'For luxury EVs & multi-car households',
    description: 'Year-round priority bay scheduling, GCC AC cooling optimization, UV ceramic exterior detailing, and zero cancellation fees.',
    billingCycle: 'annual',
    price: 165.0,
    currency: 'OMR',
    savingsPercent: 18,
    includedServiceIds: ['svc-general-maintenance', 'svc-exterior-detailing', 'svc-interior-cleaning', 'svc-ac-repair'],
    highlights: ['Priority same-day bay access', 'UV SiO2 ceramic exterior detail', 'GCC AC cooling & fluid calibration'],
    active: true,
    updatedAt: nowIso,
  },
];

// Working days in Oman: Saturday(6), Sunday(0), Monday(1), Tuesday(2), Wednesday(3), Thursday(4); Closed Friday(5)
export const OMAN_WORKING_DAYS = [0, 1, 2, 3, 4, 6];

export const DEFAULT_LOCATIONS: WorkshopLocation[] = [
  {
    id: 'loc-muscat-alkhuwair',
    name: 'DreamonX — Muscat Al Khuwair Flagship',
    address: 'Al Khuwair South, Way 3512, Muscat, Sultanate of Oman',
    city: 'Muscat',
    phone: '+968 2450 8810',
    email: 'muscat@dreamonx.om',
    lat: 23.588,
    lng: 58.4059,
    openHour: 8,
    closeHour: 19,
    closedDays: [5], // Friday closed
    capacityPerSlot: 4,
    active: true,
  },
  {
    id: 'loc-sohar-hub',
    name: 'DreamonX — Sohar Automotive Hub',
    address: 'Al Muladda Industrial Zone, Block 4, Sohar, Sultanate of Oman',
    city: 'Sohar',
    phone: '+968 2684 3120',
    email: 'sohar@dreamonx.om',
    lat: 24.3461,
    lng: 56.7075,
    openHour: 8,
    closeHour: 18,
    closedDays: [5],
    capacityPerSlot: 3,
    active: true,
  },
  {
    id: 'loc-salalah-lab',
    name: 'DreamonX — Salalah Performance Lab',
    address: 'Awqad Industrial Area, Street 18, Salalah, Sultanate of Oman',
    city: 'Salalah',
    phone: '+968 2321 7740',
    email: 'salalah@dreamonx.om',
    lat: 17.0151,
    lng: 54.0924,
    openHour: 8,
    closeHour: 18,
    closedDays: [5],
    capacityPerSlot: 3,
    active: true,
  },
];

export const DEFAULT_MECHANICS: Mechanic[] = [
  {
    id: 'mech-john-davis',
    name: 'John Davis',
    title: 'Master Diagnostic Specialist',
    bio: '18 years specializing in European powertrains, high-voltage EV architecture, and oscilloscope fault isolation.',
    photoUrl: IMG_MECH_JOHN_DAVIS,
    locationId: 'loc-muscat-alkhuwair',
    specialties: ['Engine Diagnostics', 'Transmission Service', 'Full Vehicle Inspection', 'Battery Replacement'],
    yearsExperience: 18,
    rating: 4.97,
    available: true,
    workingDays: OMAN_WORKING_DAYS,
    shiftStart: '08:00',
    shiftEnd: '18:00',
    updatedAt: nowIso,
  },
  {
    id: 'mech-elena-rostova',
    name: 'Elena Rostova',
    title: 'Chassis & Alignment Lead',
    bio: 'Motorsport-trained specialist focused on 3D optical alignment, suspension geometry, and ceramic brake systems.',
    photoUrl: IMG_MECH_ELENA_ROSTOVA,
    locationId: 'loc-muscat-alkhuwair',
    specialties: ['Brake Repair', 'Wheel Alignment', 'Suspension Repair', 'Tire Replacement'],
    yearsExperience: 12,
    rating: 4.95,
    available: true,
    workingDays: OMAN_WORKING_DAYS,
    shiftStart: '09:00',
    shiftEnd: '19:00',
    updatedAt: nowIso,
  },
  {
    id: 'mech-marcus-chen',
    name: 'Marcus Chen',
    title: 'EV & GCC Climate Systems Specialist',
    bio: 'OEM Master Certified in hybrid thermal management, GCC AC cooling calibration, and preventative fleet care.',
    photoUrl: IMG_MECH_MARCUS_CHEN,
    locationId: 'loc-sohar-hub',
    specialties: ['AC Repair & GCC Cooling', 'General Car Maintenance', 'Oil Change', 'Battery Replacement'],
    yearsExperience: 10,
    rating: 4.92,
    available: true,
    workingDays: OMAN_WORKING_DAYS,
    shiftStart: '08:00',
    shiftEnd: '18:00',
    updatedAt: nowIso,
  },
  {
    id: 'mech-sora-takahashi',
    name: 'Sora Takahashi',
    title: 'Master Detailer & Surface Artisan',
    bio: 'Certified paint-correction specialist trained in multi-stage clearcoat refinement and UV ceramic chemistry.',
    photoUrl: IMG_MECH_SORA_TAKAHASHI,
    locationId: 'loc-salalah-lab',
    specialties: ['Exterior Detailing', 'Interior Cleaning', 'Car Washing'],
    yearsExperience: 9,
    rating: 4.98,
    available: true,
    workingDays: OMAN_WORKING_DAYS,
    shiftStart: '08:00',
    shiftEnd: '18:00',
    updatedAt: nowIso,
  },
];

export const DEFAULT_COUPONS: Coupon[] = [
  {
    id: 'coupon-welcome15',
    code: 'WELCOME15',
    title: '15% Off First Precision Service',
    description: 'Enjoy 15% savings on any booking over 25.000 OMR across all DreamonX Oman locations.',
    discountType: 'percent',
    discountValue: 15,
    minSpend: 25.0,
    currency: 'OMR',
    active: true,
    expiresAt: '2027-12-31',
  },
  {
    id: 'coupon-brake15',
    code: 'BRAKE15',
    title: '15.000 OMR Off Brake & Chassis Care',
    description: 'Flat 15.000 OMR credit on brake repair, suspension, or chassis packages over 50.000 OMR.',
    discountType: 'fixed',
    discountValue: 15.0,
    minSpend: 50.0,
    currency: 'OMR',
    active: true,
    expiresAt: '2027-06-30',
  },
  {
    id: 'coupon-evcare20',
    code: 'EVCARE20',
    title: '20% Off Diagnostics & Electrical',
    description: 'Save 20% on full ECU diagnostics, battery calibration, or 150-point inspection over 30.000 OMR.',
    discountType: 'percent',
    discountValue: 20,
    minSpend: 30.0,
    currency: 'OMR',
    active: true,
    expiresAt: '2027-09-30',
  },
];

export const DEFAULT_SETTINGS: WorkshopSettings = {
  businessName: 'DreamonX',
  tagline: 'Precision Automotive Engineering & Scheduled Bay Care in Oman',
  country: 'Oman',
  currency: 'OMR',
  timezone: 'Asia/Muscat',
  supportEmail: 'concierge@dreamonx.om',
  supportPhone: '+968 2450 8810',
  cancellationWindowHours: 12,
  allowMechanicSelection: true,
  businessHoursSummary: 'Sat–Thu 08:00–19:00 GST · Closed Fridays',
  updatedAt: nowIso,
};

export const FAQ_ITEMS = [
  {
    q: 'How does real-time bay scheduling prevent double bookings?',
    a: 'Every time slot is backed by live workshop bay capacity and technician shifts across Muscat, Sohar, and Salalah. When you confirm an appointment, an atomic reservation lock reserves your bay so no two vehicles can be booked into the same slot.',
  },
  {
    q: 'What is your cancellation and rescheduling policy?',
    a: 'You can reschedule or cancel eligible appointments directly from your Customer Dashboard up to 12 hours before your scheduled bay time (Asia/Muscat time) with zero penalty.',
  },
  {
    q: 'Are all prices displayed in Omani Rial (OMR)?',
    a: 'Yes. All service fees, diagnostic packages, invoices, and promotional discounts are priced transparently in Omani Rial (OMR / ر.ع.) to three decimal places.',
  },
  {
    q: 'Do you service electric, hybrid, and GCC-spec vehicles?',
    a: 'Yes. All DreamonX Oman locations feature certified high-voltage bays, GCC high-ambient cooling diagnostics, and OEM telemetry tooling for luxury, daily, hybrid, and electric vehicles.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'You can settle invoices directly at the workshop upon vehicle pickup via cash or card terminal, or use online checkout whenever a verified payment gateway is enabled on the server.',
  },
];

export const DEFAULT_SERVICE_IMAGE_BY_ID: Record<string, string> = Object.fromEntries(
  DEFAULT_SERVICES.map((s) => [s.id, s.imageUrl || ''])
);

export const DEFAULT_SERVICE_BY_ID: Record<string, ServiceItem> = Object.fromEntries(
  DEFAULT_SERVICES.map((s) => [s.id, s])
);

export const DEFAULT_PACKAGE_BY_ID: Record<string, ServicePackage> = Object.fromEntries(
  DEFAULT_PACKAGES.map((p) => [p.id, p])
);

export const DEFAULT_MECHANIC_PHOTO_BY_ID: Record<string, string> = Object.fromEntries(
  DEFAULT_MECHANICS.map((m) => [m.id, m.photoUrl || ''])
);

export const DEFAULT_COUPON_BY_ID: Record<string, Coupon> = Object.fromEntries(
  DEFAULT_COUPONS.map((c) => [c.id, c])
);

const LEGACY_LOCATION_ID_MAP: Record<string, WorkshopLocation> = {
  'loc-bayview-hq': DEFAULT_LOCATIONS[0],
  'loc-peninsula-hub': DEFAULT_LOCATIONS[1],
  'loc-eastbay-lab': DEFAULT_LOCATIONS[2],
};

export function normalizeAssetUrlToWebp(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/images/') && url.endsWith('.jpg')) {
    return `${url.slice(0, -4)}.webp`;
  }
  return url;
}

export function resolveUniqueServiceImage(service: ServiceItem): string {
  const mapped = DEFAULT_SERVICE_IMAGE_BY_ID[service.id];
  const normalizedIncoming = normalizeAssetUrlToWebp(service.imageUrl);
  if (!mapped) return normalizedIncoming;
  if (!normalizedIncoming) return mapped;
  if (LEGACY_SHARED_IMAGES.has(normalizedIncoming) && normalizedIncoming !== mapped) {
    return mapped;
  }
  return normalizedIncoming;
}

export function resolveUniqueMechanicPhoto(mechanic: Mechanic): string {
  const mapped = DEFAULT_MECHANIC_PHOTO_BY_ID[mechanic.id];
  const normalizedIncoming = normalizeAssetUrlToWebp(mechanic.photoUrl);
  if (!mapped) return normalizedIncoming;
  if (!normalizedIncoming) return mapped;
  if (LEGACY_SHARED_IMAGES.has(normalizedIncoming) && normalizedIncoming !== mapped) {
    return mapped;
  }
  return normalizedIncoming;
}

export function normalizeServiceForOman(svc: ServiceItem): ServiceItem {
  const canonical = DEFAULT_SERVICE_BY_ID[svc.id];
  const imageUrl = resolveUniqueServiceImage(svc);
  if (canonical && svc.currency !== 'OMR') {
    return {
      ...canonical,
      available: svc.available ?? canonical.available,
      imageUrl,
    };
  }
  return {
    ...svc,
    currency: 'OMR',
    imageUrl,
  };
}

export function normalizePackageForOman(pkg: ServicePackage): ServicePackage {
  const canonical = DEFAULT_PACKAGE_BY_ID[pkg.id];
  if (canonical && pkg.currency !== 'OMR') {
    return { ...canonical, active: pkg.active ?? canonical.active };
  }
  return { ...pkg, currency: 'OMR' };
}

export function normalizeLocationForOman(loc: WorkshopLocation): WorkshopLocation {
  const mapped = LEGACY_LOCATION_ID_MAP[loc.id];
  if (mapped) {
    // Preserve Firestore document ID so booking rules exists(/locations/$(locationId)) always succeed,
    // while displaying DreamonX Oman location metadata and Friday closed schedule.
    return {
      ...mapped,
      id: loc.id,
      active: loc.active ?? mapped.active,
    };
  }
  return {
    ...loc,
    name: loc.name.replace(/AutoCare Pro/gi, 'DreamonX'),
  };
}

export function normalizeMechanicForOman(mech: Mechanic): Mechanic {
  const mappedLoc = LEGACY_LOCATION_ID_MAP[mech.locationId];
  return {
    ...mech,
    locationId: mappedLoc ? mech.locationId : mech.locationId,
    photoUrl: resolveUniqueMechanicPhoto(mech),
    workingDays: mech.workingDays?.length === 6 && mech.workingDays.includes(5) ? OMAN_WORKING_DAYS : mech.workingDays,
  };
}

export function normalizeCouponForOman(cpn: Coupon): Coupon {
  const canonical = DEFAULT_COUPON_BY_ID[cpn.id];
  if (canonical && cpn.currency !== 'OMR') {
    return { ...canonical, active: cpn.active ?? canonical.active };
  }
  return { ...cpn, currency: 'OMR' };
}

export function normalizeSettingsForOman(settings?: WorkshopSettings | null): WorkshopSettings {
  if (
    settings &&
    settings.currency === 'OMR' &&
    settings.country === 'Oman' &&
    settings.businessName.toLowerCase().includes('dreamonx')
  ) {
    return settings;
  }
  return {
    ...DEFAULT_SETTINGS,
    cancellationWindowHours:
      settings?.cancellationWindowHours ?? DEFAULT_SETTINGS.cancellationWindowHours,
    allowMechanicSelection:
      settings?.allowMechanicSelection ?? DEFAULT_SETTINGS.allowMechanicSelection,
    updatedAt: settings?.updatedAt || DEFAULT_SETTINGS.updatedAt,
  };
}
