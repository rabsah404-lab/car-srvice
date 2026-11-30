import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Clock,
  Copy,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { FAQ_ITEMS, HERO_BAY_IMAGE } from '../data/seedCatalog';
import { formatOMR, formatOmanDate } from '../lib/oman';
import {
  AnimatedCounter,
  PageTransition,
  SmartImage,
  StaggerGrid,
  StaggerItem,
} from '../components/ui/MotionPrimitives';

export const HomePage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const { services, packages, mechanics, reviews, coupons, locations, settings } = useData();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const featuredServices = services.filter((s) => s.available).slice(0, 6);
  const activeCoupons = coupons.filter((c) => c.active);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <PageTransition>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 ambient-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-mono tracking-wider uppercase text-[#2878FF] dark:text-[#39C6E8] mb-3">
                DreamonX Oman · Precision Bay Scheduling
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Your Car Deserves Precision Care.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
                Schedule dealer-grade maintenance, desert-climate AC servicing, and ECU diagnostics
                across Muscat, Sohar, and Salalah with real-time bay availability and transparent OMR
                invoicing.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  Book a Service
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/services')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[#2878FF] dark:hover:border-[#39C6E8] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Services
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="relative h-64 sm:h-80 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl"
              >
                <SmartImage
                  src={HERO_BAY_IMAGE}
                  alt="Precision automotive diagnostic bay at DreamonX Oman"
                  priority
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/85 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 text-xs text-slate-200">
                  <span className="truncate">{locations[0]?.name || 'DreamonX Muscat — Al Khuwair'}</span>
                  <span className="font-mono text-[#39C6E8] shrink-0">
                    {settings.businessHoursSummary || 'Sat–Thu 08:00–18:00'}
                  </span>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Full-width 4-column metrics strip */}
          <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                <AnimatedCounter value={services.length} />
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Specialized Service Disciplines
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                <AnimatedCounter value={locations.length} />
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Oman Regional Service Hubs
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">
                <AnimatedCounter value={mechanics.length} />
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Master Certified Technicians
              </p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold font-display text-[#2878FF] dark:text-[#39C6E8]">
                <AnimatedCounter value={24} suffix=" mo" />
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Mechanical Workmanship Warranty
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: OUR SERVICES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Our Services
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2 max-w-xl">
              Factory-calibrated mechanical, climate control, diagnostic, and ceramic care priced
              transparently in Omani Rials (OMR).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/services')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2878FF] dark:text-[#39C6E8] hover:underline whitespace-nowrap shrink-0"
          >
            View all {services.length} services
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredServices.map((svc) => (
            <StaggerItem key={svc.id}>
              <div className="group h-full flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] overflow-hidden hover:border-[#2878FF]/60 transition-colors">
                <div className="aspect-[4/3] overflow-hidden bg-slate-900">
                  <SmartImage
                    src={svc.imageUrl}
                    alt={svc.name}
                    fallbackLabel={svc.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    {svc.category} · <span className="font-mono">{svc.durationMins} mins</span>
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                    {svc.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mb-5 flex-1">
                    {svc.description}
                  </p>
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                      {formatOMR(svc.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/book?serviceId=${svc.id}`)}
                      className="px-4 py-2 rounded-lg bg-[#2878FF]/10 hover:bg-[#2878FF] text-[#2878FF] hover:text-white dark:text-[#39C6E8] dark:hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* SECTION 2: WHY CHOOSE DREAMONX */}
      <section className="border-y border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#0D1B2D]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Why Choose DreamonX Oman
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
              Engineered for Omani driving conditions to remove guesswork, waiting queues, and unclear quotes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426] p-6">
              <Clock className="w-6 h-6 text-[#2878FF] mb-4" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                Live Bay Capacity &amp; Zero Double Bookings
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Appointment slots are calculated in real time in Asia/Muscat time against active
                workshop bays, service durations, and technician shifts.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426] p-6">
              <Wrench className="w-6 h-6 text-[#39C6E8] mb-4" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                7-Stage Live Bay Progress
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Follow your vehicle from check-in and inspection through parts verification and
                final road-test completion with instant status notifications.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426] p-6">
              <ShieldCheck className="w-6 h-6 text-[#2878FF] mb-4" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                OEM Parts &amp; Digital OMR Invoices
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Every completed service updates your vehicle timeline, kilometer reminders, and
                downloadable Omani Rial invoices with clear payment status.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: HOW IT WORKS */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            How It Works
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
            From service selection to vehicle handover in four transparent steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01. Choose Service & Vehicle',
              desc: 'Pick from 14 specialized services and select your registered vehicle or add a new car in seconds.',
            },
            {
              step: '02. Lock Real-Time Bay',
              desc: 'Select Muscat, Sohar, or Salalah workshop, choose an open Sat–Thu slot, and pick a technician.',
            },
            {
              step: '03. Track Live Progress',
              desc: 'Receive live updates as your technician advances through inspection, service, and quality checks.',
            },
            {
              step: '04. Settle Invoice & Track Care',
              desc: 'Download your itemized OMR invoice, settle at workshop pickup, and monitor maintenance reminders.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6"
            >
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                {item.step}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: FEATURED SERVICE PACKAGES */}
      <section className="border-y border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#0D1B2D]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Featured Service Packages
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
              Bundled preventative plans designed for Oman highways and summer heat with guaranteed OMR savings.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {packages
              .filter((p) => p.active)
              .map((pkg, idx) => (
                <div
                  key={pkg.id}
                  className={`rounded-xl border p-6 flex flex-col justify-between ${
                    idx === 1
                      ? 'border-[#2878FF] bg-white dark:bg-[#071426] shadow-lg'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426]'
                  }`}
                >
                  <div>
                    <p className="text-xs text-[#2878FF] dark:text-[#39C6E8] font-medium mb-1">
                      {pkg.audience || 'Maintenance Bundle'} · {pkg.billingCycle}
                    </p>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                      {pkg.name}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
                      {pkg.description}
                    </p>
                    <div className="flex items-baseline gap-2 mb-6">
                      <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                        {formatOMR(pkg.price)}
                      </span>
                      {pkg.savingsPercent && (
                        <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                          Save {pkg.savingsPercent}%
                        </span>
                      )}
                    </div>
                    <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 mb-6">
                      {(pkg.highlights || []).map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#39C6E8] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        `/book?serviceId=${pkg.includedServiceIds?.[0] || services[0]?.id || ''}`
                      )
                    }
                    className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                      idx === 1
                        ? 'bg-[#2878FF] hover:bg-[#1E64DB] text-white'
                        : 'border border-slate-300 dark:border-slate-700 hover:border-[#2878FF] text-slate-900 dark:text-white'
                    }`}
                  >
                    Book Package
                  </button>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: OUR PROFESSIONAL TECHNICIANS */}
      <section id="about-us" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Our Certified Technicians
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2 max-w-xl">
              OEM factory-certified specialists across Oman whom you can request directly during booking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/book')}
            className="text-sm font-semibold text-[#2878FF] dark:text-[#39C6E8] hover:underline whitespace-nowrap shrink-0"
          >
            Choose your technician
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {mechanics.map((mech) => (
            <div
              key={mech.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] overflow-hidden flex flex-col"
            >
              <div className="aspect-square overflow-hidden bg-slate-900">
                <SmartImage
                  src={mech.photoUrl}
                  alt={mech.name}
                  fallbackLabel={mech.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#2878FF] dark:text-[#39C6E8] font-medium">
                  {mech.title}
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {mech.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-1">
                  {mech.yearsExperience || 8}+ yrs exp · ★ {mech.rating?.toFixed(2) || '4.9'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 line-clamp-3 flex-1">
                  {mech.bio || mech.specialties.join(' · ')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 6: VERIFIED CUSTOMER REVIEWS */}
      <section className="border-y border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#0D1B2D]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Verified Customer Reviews
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                Reviews are exclusively verified against completed DreamonX Oman appointments.
              </p>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426] p-8 text-center">
              <Award className="w-8 h-8 text-[#39C6E8] mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                Verified Review Ledger Active
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Only customers with completed service appointments can publish verified reviews.
                Complete your first appointment to share feedback.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426] p-6"
                >
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed mb-4">
                    “{rev.comment}”
                  </p>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {rev.customerName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {rev.serviceName || 'Verified Service'} · {formatOmanDate(rev.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 7: SPECIAL OFFERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Special Offers
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
            Apply any active promotional code directly in the booking checkout summary.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeCoupons.map((cpn) => (
            <div
              key={cpn.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-mono text-[#39C6E8] mb-2">
                  {cpn.discountType === 'percent'
                    ? `${cpn.discountValue}% OFF`
                    : `${formatOMR(cpn.discountValue)} OFF`}{' '}
                  · Min spend {formatOMR(cpn.minSpend)}
                </p>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  {cpn.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
                  {cpn.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <code className="text-sm font-mono font-semibold text-slate-900 dark:text-white">
                  {cpn.code}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyCode(cpn.code)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#2878FF] hover:text-white text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {copiedCode === cpn.code ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Code
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 8: FAQ */}
      <section className="border-t border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#0D1B2D]/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071426]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm sm:text-base font-medium text-slate-900 dark:text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 9: CONTACT CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Need Fleet Support or Technical Consultation?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#39C6E8]" /> {locations.length} Oman Service Centers
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{settings.supportPhone}</span>
              <span aria-hidden="true">·</span>
              <span>{settings.supportEmail}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Contact DreamonX Desk
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </PageTransition>
  );
};
