import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send, ChevronDown } from 'lucide-react';
import { z } from 'zod';
import { useData } from '../context/DataContext';
import { FAQ_ITEMS } from '../data/seedCatalog';
import { formatClosedDaysLabel } from '../lib/oman';
import { contactSchema } from '../lib/validation';
import { submitContactMessage } from '../services/firestoreService';
import { WorkshopMap } from '../components/maps/WorkshopMap';
import { PageTransition } from '../components/ui/MotionPrimitives';

type ContactValues = z.infer<typeof contactSchema>;

export const ContactPage: React.FC = () => {
  const { locations, settings } = useData();
  const [selectedLocId, setSelectedLocId] = useState(locations[0]?.id || '');
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
  });

  const onSubmit = async (values: ContactValues) => {
    setErrorMsg(null);
    try {
      await submitContactMessage(values);
      setSubmitted(true);
      form.reset();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message.');
    }
  };

  return (
    <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
          DreamonX Oman Locations &amp; Support
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">
          Reach our Oman service advisors in Muscat, Sohar, or Salalah, inspect workshop coordinates,
          or browse scheduling and warranty guidance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contact Form */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Send a Message
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            Direct messages are routed to our Oman service concierge team for follow-up.
          </p>

          {submitted && (
            <div className="mb-6 p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Message received</p>
                <p className="text-xs mt-0.5">
                  Thank you for contacting {settings.businessName || 'DreamonX'}. A workshop advisor
                  will respond shortly.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  {...form.register('name')}
                  placeholder="Salim Al Harthi"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-rose-500 mt-1">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  {...form.register('email')}
                  placeholder="customer@example.om"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
                {form.formState.errors.email && (
                  <p className="text-xs text-rose-500 mt-1">{form.formState.errors.email.message}</p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Oman Phone (Optional)
                </label>
                <input
                  type="tel"
                  {...form.register('phone')}
                  placeholder="+968 9123 4567"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
                {form.formState.errors.phone && (
                  <p className="text-xs text-rose-500 mt-1">{form.formState.errors.phone.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  {...form.register('subject')}
                  placeholder="AC inspection / Fleet quote in OMR"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
                />
                {form.formState.errors.subject && (
                  <p className="text-xs text-rose-500 mt-1">{form.formState.errors.subject.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                {...form.register('message')}
                placeholder="Tell us about your vehicle, symptoms, or preferred Oman workshop..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071426] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#2878FF]"
              />
              {form.formState.errors.message && (
                <p className="text-xs text-rose-500 mt-1">{form.formState.errors.message.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              <Send className="w-4 h-4" />
              {form.formState.isSubmitting ? 'Sending...' : 'Submit Inquiry'}
            </button>
          </form>
        </div>

        {/* Workshop Details & Info */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Direct Oman Concierge Desk
            </h2>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#39C6E8]" />
                <span className="font-mono">{settings.supportPhone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#39C6E8]" />
                <span>{settings.supportEmail}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#39C6E8]" />
                <span>{settings.businessHoursSummary || 'Sat–Thu 08:00–18:00 (Closed Fridays)'}</span>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {locations.map((loc) => (
              <div
                key={loc.id}
                onClick={() => setSelectedLocId(loc.id)}
                className={`cursor-pointer rounded-xl border p-5 transition-colors ${
                  selectedLocId === loc.id
                    ? 'border-[#2878FF] bg-[#2878FF]/5 dark:bg-[#0D1B2D]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#2878FF] shrink-0 mt-1" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {loc.name}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {loc.address}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 mt-1">
                        {String(loc.openHour).padStart(2, '0')}:00–
                        {String(loc.closeHour).padStart(2, '0')}:00 · Closed{' '}
                        {formatClosedDaysLabel(loc.closedDays)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-500 shrink-0">
                    {loc.capacityPerSlot} bays
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Google Map */}
      <WorkshopMap
        locations={locations}
        selectedLocationId={selectedLocId}
        onSelectLocation={setSelectedLocId}
      />

      {/* Support FAQ */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 sm:p-8">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Support FAQ</h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {FAQ_ITEMS.map((item, i) => (
            <div key={item.q} className="py-3.5">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between gap-4 text-left"
              >
                <span className="text-sm font-medium text-slate-900 dark:text-white">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    openFaq === i ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === i && (
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  {item.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </PageTransition>
  );
};
