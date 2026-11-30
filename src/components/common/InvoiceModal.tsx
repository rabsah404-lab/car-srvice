import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Printer, X } from 'lucide-react';
import {
  formatOMR,
  formatOmanDate,
  formatPaymentMethod,
  formatPaymentStatus,
} from '../../lib/oman';
import { Booking, PaymentRecord } from '../../types/autocare';

export const InvoiceModal: React.FC<{
  booking: Booking | null;
  payment?: PaymentRecord | null;
  businessName?: string;
  supportEmail?: string;
  supportPhone?: string;
  onClose: () => void;
}> = ({
  booking,
  payment,
  businessName = 'DreamonX',
  supportEmail = 'concierge@dreamonx.om',
  supportPhone = '+968 2450 8810',
  onClose,
}) => {
  if (!booking) return null;

  const invoiceNum = payment?.invoiceNumber || `INV-${booking.reference}`;
  const methodLabel = formatPaymentMethod(booking.paymentMethod);
  const statusLabel = formatPaymentStatus(booking.paymentStatus).label;

  const handleDownloadTextInvoice = () => {
    const lines = [
      `${businessName.toUpperCase()} OMAN — DIGITAL SERVICE INVOICE`,
      `=================================================`,
      `Invoice Number: ${invoiceNum}`,
      `Booking Reference: ${booking.reference}`,
      `Date Issued: ${formatOmanDate(booking.createdAt)}`,
      ``,
      `Customer: ${booking.customerName || 'Customer'} (${booking.customerEmail || ''})`,
      `Vehicle: ${booking.vehicleSummary || booking.vehicleId}`,
      `Workshop: ${booking.locationName || booking.locationId}`,
      `Appointment: ${formatOmanDate(booking.date)} at ${booking.timeSlot} (Oman Time)`,
      `Assigned Technician: ${booking.mechanicName || 'Workshop Assigned'}`,
      ``,
      `ITEMIZED CHARGES (OMR)`,
      `-------------------------------------------------`,
      `${booking.serviceName || 'Automotive Service'} (${booking.serviceDurationMins || 60} min): ${formatOMR(booking.subtotal ?? booking.totalAmount, true)}`,
      booking.discountAmount
        ? `Promotional Discount (${booking.couponCode || 'Promo'}): -${formatOMR(booking.discountAmount)}`
        : null,
      `TOTAL AMOUNT: ${formatOMR(booking.totalAmount, true)}`,
      ``,
      `Payment Method: ${methodLabel}`,
      `Payment Status: ${statusLabel}`,
      `Service Status: ${booking.status}`,
      ``,
      `Support: ${supportEmail} | ${supportPhone}`,
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoiceNum}-invoice.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          className="relative w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6 md:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs font-mono text-[#39C6E8] mb-1">{invoiceNum}</p>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                {businessName} Oman Service Invoice
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {supportEmail} · {supportPhone}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 dark:border-slate-800 text-sm">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Billed To</p>
              <p className="font-semibold text-slate-900 dark:text-white">
                {booking.customerName || 'Customer'}
              </p>
              <p className="text-slate-600 dark:text-slate-300 text-xs mt-0.5">
                {booking.customerEmail}
              </p>
              {booking.customerPhone && (
                <p className="text-slate-500 text-xs mt-0.5 font-mono">{booking.customerPhone}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Appointment Details</p>
              <p className="font-mono text-xs text-slate-900 dark:text-white">
                Ref: {booking.reference}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {booking.vehicleSummary}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {formatOmanDate(booking.date)} at {booking.timeSlot} · {booking.locationName}
              </p>
            </div>
          </div>

          <div className="py-6 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">
                  {booking.serviceName}
                </p>
                <p className="text-xs text-slate-500">
                  Estimated bay duration: {booking.serviceDurationMins || 60} mins · Technician:{' '}
                  {booking.mechanicName || 'Assigned at Workshop'}
                </p>
              </div>
              <span className="font-mono font-medium text-slate-900 dark:text-white">
                {formatOMR(booking.subtotal ?? booking.totalAmount)}
              </span>
            </div>

            {(booking.discountAmount || 0) > 0 && (
              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                <span className="text-xs">
                  Promo Discount {booking.couponCode ? `(${booking.couponCode})` : ''}
                </span>
                <span className="font-mono">-{formatOMR(booking.discountAmount || 0)}</span>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <p className="text-base font-semibold text-slate-900 dark:text-white">
                  Total Amount
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Method: {methodLabel} · Status:{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {statusLabel}
                  </span>
                </p>
              </div>
              <span className="text-2xl font-bold font-mono text-[#2878FF] dark:text-[#39C6E8] text-right">
                {formatOMR(booking.totalAmount, true)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              type="button"
              onClick={handleDownloadTextInvoice}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Invoice
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
