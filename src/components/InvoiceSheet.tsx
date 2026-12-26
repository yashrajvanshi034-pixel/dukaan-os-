import { Printer, X } from 'lucide-react';
import { Bill, ShopSettings } from '../types/dukaan';
import { formatDateTime, formatINR } from '../utils/imei';

interface InvoiceSheetProps {
  bill: Bill;
  settings: ShopSettings;
  compact?: boolean;
}

const PAYMENT_LABELS: Record<Bill['paymentMethod'], string> = {
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
  emi: 'EMI / Finance',
};

export function InvoiceSheet({ bill, settings, compact = false }: InvoiceSheetProps) {
  const accent = settings.accentColor || '#008A3C';
  const template = settings.invoiceTemplate || 'classic';
  const fontClass =
    settings.invoiceFont === 'serif'
      ? 'font-serif'
      : settings.invoiceFont === 'mono'
      ? 'font-mono'
      : 'font-sans';

  const initials = (settings.shopName || 'DS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const isModern = template === 'modern';
  const isCompact = template === 'compact';

  const shopIdentityBlock = (invertText = false) => (
    <div className="flex items-start gap-3.5">
      {settings.logoDataUrl ? (
        <img
          src={settings.logoDataUrl}
          alt={settings.shopName}
          referrerPolicy="no-referrer"
          className={`shrink-0 object-contain bg-white ${
            isCompact ? 'h-12 w-12 border border-slate-900' : 'h-14 w-14 rounded-lg border border-slate-200'
          }`}
        />
      ) : (
        <div
          className={`flex shrink-0 items-center justify-center text-lg font-bold ${
            isCompact ? 'h-12 w-12 border-2 border-slate-900 text-white' : 'h-14 w-14 rounded-lg'
          } ${invertText ? 'bg-white text-slate-900' : 'text-white'}`}
          style={invertText ? undefined : { backgroundColor: accent }}
        >
          {initials}
        </div>
      )}
      <div className="min-w-0">
        <h2
          className={`${compact ? 'text-lg' : 'text-2xl'} font-bold tracking-tight ${
            invertText ? 'text-white' : 'text-slate-900'
          }`}
        >
          {settings.shopName || 'Your Shop Name'}
        </h2>
        {settings.tagline && (
          <p className={`mt-0.5 ${invertText ? 'text-white/85' : 'text-slate-600'}`}>
            {settings.tagline}
          </p>
        )}
        <p
          className={`mt-1.5 max-w-md text-xs leading-relaxed ${
            invertText ? 'text-white/85' : 'text-slate-600'
          }`}
        >
          {settings.address}
        </p>
        <div
          className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${
            invertText ? 'text-white/90' : 'text-slate-600'
          }`}
        >
          {settings.phone && <span>Ph: {settings.phone}</span>}
          {settings.phone && settings.email && <span aria-hidden="true">·</span>}
          {settings.email && <span>{settings.email}</span>}
        </div>
        {settings.gstin && (
          <p
            className={`mt-1 font-mono text-xs font-semibold ${
              invertText ? 'text-white' : 'text-slate-900'
            }`}
          >
            GSTIN: {settings.gstin}
          </p>
        )}
      </div>
    </div>
  );

  const invoiceMetaBlock = (invertText = false) => (
    <div className="sm:text-right shrink-0">
      <p
        className={`text-base font-bold tracking-wide ${
          invertText ? 'text-white' : ''
        }`}
        style={invertText ? undefined : { color: accent }}
      >
        TAX INVOICE
      </p>
      <p
        className={`mt-1 font-mono text-sm font-bold ${
          invertText ? 'text-white' : 'text-slate-900'
        }`}
      >
        {bill.invoiceNumber}
      </p>
      <p className={`mt-0.5 text-xs ${invertText ? 'text-white/85' : 'text-slate-600'}`}>
        {formatDateTime(bill.createdAt)}
      </p>
      <p className={`mt-0.5 text-xs font-medium ${invertText ? 'text-white/95' : 'text-slate-700'}`}>
        Payment: {PAYMENT_LABELS[bill.paymentMethod]}
      </p>
    </div>
  );

  return (
    <div
      className={`print-only-sheet w-full bg-white text-slate-900 ${fontClass} ${
        compact ? 'text-xs' : 'text-sm'
      } ${
        isCompact
          ? 'border-2 border-slate-900 p-4 sm:p-5'
          : isModern
          ? 'overflow-hidden rounded-xl border border-slate-200'
          : 'rounded-xl border border-slate-200 p-6 sm:p-8'
      }`}
    >
      {/* Classic Header Accent Rule */}
      {template === 'classic' && (
        <div
          className="mb-6 h-1.5 w-full rounded-sm"
          style={{ backgroundColor: accent }}
        />
      )}

      {/* Header */}
      {isModern ? (
        <div
          className="flex flex-col justify-between gap-5 px-6 py-6 sm:flex-row sm:items-start sm:px-8"
          style={{ backgroundColor: accent }}
        >
          {shopIdentityBlock(true)}
          {invoiceMetaBlock(true)}
        </div>
      ) : (
        <div
          className={`flex flex-col justify-between gap-5 sm:flex-row sm:items-start ${
            isCompact ? 'border-b-2 border-slate-900 pb-4' : 'border-b border-slate-200 pb-6'
          }`}
        >
          {shopIdentityBlock(false)}
          {invoiceMetaBlock(false)}
        </div>
      )}

      <div className={isModern ? 'p-6 sm:p-8' : ''}>
        {/* Customer Details */}
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
            isCompact
              ? 'border-b border-slate-900 py-3'
              : 'border-b border-slate-200 py-4'
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Bill To</p>
            <p className="mt-1 font-bold text-slate-900">{bill.customerName}</p>
            {bill.customerPhone && (
              <p className="mt-0.5 font-mono text-xs text-slate-600">
                +91 {bill.customerPhone}
              </p>
            )}
            {bill.customerAddress && (
              <p className="mt-0.5 text-xs text-slate-600">{bill.customerAddress}</p>
            )}
            {bill.customerGstin && (
              <p className="mt-1 font-mono text-xs text-slate-800">
                Customer GSTIN: {bill.customerGstin}
              </p>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold text-slate-500 uppercase">GST Mode</p>
            <p className="mt-1 text-xs font-semibold text-slate-800">
              {bill.gstRate > 0
                ? `${bill.gstRate}% (${bill.gstInclusive ? 'Inclusive' : 'Exclusive'})`
                : 'Exempt / No GST (0%)'}
            </p>
            {bill.notes && (
              <p className="mt-1.5 text-xs text-slate-600">Note: {bill.notes}</p>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className={isCompact ? 'mt-3 overflow-x-auto' : 'mt-4 overflow-x-auto'}>
          <table
            className={`w-full border-collapse text-left ${
              isCompact ? 'border border-slate-900' : ''
            }`}
          >
            <thead>
              <tr
                className={
                  isModern
                    ? 'text-xs font-semibold text-white'
                    : isCompact
                    ? 'border-b border-slate-900 bg-slate-100 text-xs font-bold text-slate-900'
                    : 'border-b-2 text-xs font-semibold text-slate-700'
                }
                style={
                  isModern
                    ? { backgroundColor: accent }
                    : isCompact
                    ? undefined
                    : { borderBottomColor: accent }
                }
              >
                <th className={isModern ? 'px-3 py-2.5' : isCompact ? 'border-r border-slate-900 px-2.5 py-2' : 'py-2.5 pr-3'}>
                  #
                </th>
                <th className={isModern ? 'px-3 py-2.5' : isCompact ? 'border-r border-slate-900 px-2.5 py-2' : 'py-2.5 pr-3'}>
                  Device &amp; IMEI
                </th>
                <th className={isModern ? 'px-3 py-2.5' : isCompact ? 'border-r border-slate-900 px-2.5 py-2' : 'py-2.5 pr-3'}>
                  Variant
                </th>
                <th className={`text-right ${isModern ? 'px-3 py-2.5' : isCompact ? 'px-2.5 py-2' : 'py-2.5'}`}>
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className={isCompact ? 'divide-y divide-slate-900' : 'divide-y divide-slate-200'}>
              {bill.items.map((item, idx) => (
                <tr key={item.deviceId} className="align-top">
                  <td
                    className={`font-mono text-xs text-slate-500 ${
                      isModern ? 'px-3 py-3' : isCompact ? 'border-r border-slate-900 px-2.5 py-2' : 'py-3 pr-3'
                    }`}
                  >
                    {idx + 1}
                  </td>
                  <td
                    className={
                      isModern ? 'px-3 py-3' : isCompact ? 'border-r border-slate-900 px-2.5 py-2' : 'py-3 pr-3'
                    }
                  >
                    <p className="font-semibold text-slate-900">
                      {item.brand} {item.model}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-700">
                      IMEI 1: {item.imei1}
                    </p>
                    {item.imei2 && (
                      <p className="font-mono text-[11px] text-slate-500">
                        IMEI 2: {item.imei2}
                      </p>
                    )}
                  </td>
                  <td
                    className={`text-xs text-slate-600 ${
                      isModern ? 'px-3 py-3' : isCompact ? 'border-r border-slate-900 px-2.5 py-2' : 'py-3 pr-3'
                    }`}
                  >
                    {[item.ram, item.storage, item.colour].filter(Boolean).join(' · ') || '—'}
                  </td>
                  <td
                    className={`text-right font-mono font-semibold tabular-nums text-slate-900 ${
                      isModern ? 'px-3 py-3' : isCompact ? 'px-2.5 py-2' : 'py-3'
                    }`}
                  >
                    {formatINR(item.unitPrice, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div
          className={`flex justify-end ${
            isCompact ? 'mt-3 pt-2' : 'mt-5 border-t border-slate-200 pt-4'
          }`}
        >
          <div
            className={`w-full max-w-xs space-y-1.5 text-xs ${
              isModern
                ? 'rounded-lg border border-slate-200 bg-slate-50 p-4'
                : isCompact
                ? 'border border-slate-900 p-3'
                : ''
            }`}
          >
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatINR(bill.subtotal, true)}
              </span>
            </div>
            {bill.discountAmount > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>
                  Discount
                  {bill.discountType === 'percent' ? ` (${bill.discountValue}%)` : ''}
                </span>
                <span className="font-mono tabular-nums text-emerald-700">
                  −{formatINR(bill.discountAmount, true)}
                </span>
              </div>
            )}
            {bill.gstRate > 0 && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Value</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatINR(bill.taxableAmount, true)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>CGST ({bill.gstRate / 2}%)</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatINR(bill.cgstAmount, true)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST ({bill.gstRate / 2}%)</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatINR(bill.sgstAmount, true)}
                  </span>
                </div>
              </>
            )}
            <div
              className={`flex items-center justify-between border-t-2 pt-2 text-base font-bold ${
                isCompact ? 'border-slate-900' : ''
              }`}
              style={isCompact ? undefined : { borderTopColor: accent }}
            >
              <span>Grand Total</span>
              <span
                className="font-mono tabular-nums"
                style={isCompact ? undefined : { color: accent }}
              >
                {formatINR(bill.grandTotal, true)}
              </span>
            </div>
          </div>
        </div>

        {/* Warranty & Return Policy */}
        <div
          className={`grid grid-cols-1 gap-4 text-[11px] leading-relaxed text-slate-600 sm:grid-cols-2 ${
            isCompact
              ? 'mt-5 border-t border-slate-900 pt-3'
              : 'mt-8 border-t border-slate-200 pt-5'
          }`}
        >
          {settings.warrantyPolicy && (
            <div>
              <p className="font-semibold text-slate-900">Warranty Terms</p>
              <p className="mt-0.5">{settings.warrantyPolicy}</p>
            </div>
          )}
          {settings.returnPolicy && (
            <div>
              <p className="font-semibold text-slate-900">Return &amp; Exchange Policy</p>
              <p className="mt-0.5">{settings.returnPolicy}</p>
            </div>
          )}
        </div>

        {/* Signature & Footer */}
        <div
          className={`flex flex-col justify-between gap-4 sm:flex-row sm:items-end ${
            isCompact
              ? 'mt-5 border-t border-slate-900 pt-3'
              : 'mt-8 border-t border-slate-200 pt-4'
          }`}
        >
          <p className="text-xs text-slate-500">
            {settings.footerNote || 'Thank you for your business.'}
          </p>
          <div className="sm:text-right">
            <div className="mb-1 h-8 border-b border-dashed border-slate-400 sm:ml-auto sm:w-44" />
            <p className="text-[11px] font-semibold text-slate-800">
              For {settings.shopName || 'Store'} · Authorised Signatory
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface InvoiceModalProps {
  bill: Bill | null;
  settings: ShopSettings;
  onClose: () => void;
  printLabel: string;
  closeLabel: string;
}

export function InvoicePreviewModal({
  bill,
  settings,
  onClose,
  printLabel,
  closeLabel,
}: InvoiceModalProps) {
  if (!bill) return null;

  return (
    <div
      className="print-overlay-reset fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#111B15]/60 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl">
        <div className="no-print shadow-brutal-md mb-3 flex items-center justify-between gap-3 border-2 border-[#111B15] bg-white px-4 py-3">
          <div className="min-w-0">
            <p className="font-mono truncate text-sm font-bold text-[#111B15]">
              Invoice {bill.invoiceNumber}
            </p>
            <p className="text-xs font-medium text-[#586B5F]">
              {bill.customerName} · {formatINR(bill.grandTotal, true)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="font-display shadow-brutal-sm inline-flex min-h-[38px] items-center gap-2 border-2 border-[#111B15] bg-[#05E562] px-4 py-1.5 text-sm font-bold tracking-[0.03em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              {printLabel}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="shadow-brutal-sm inline-flex min-h-[38px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-3 py-1.5 text-sm font-bold text-[#111B15] hover:bg-[#F0FAF3] whitespace-nowrap"
            >
              <X className="h-4 w-4" />
              {closeLabel}
            </button>
          </div>
        </div>

        <InvoiceSheet bill={bill} settings={settings} />
      </div>
    </div>
  );
}
