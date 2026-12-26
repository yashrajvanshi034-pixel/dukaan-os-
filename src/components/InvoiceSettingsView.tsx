import { useRef, useState } from 'react';
import { Printer, Save, Trash2, Upload } from 'lucide-react';
import { INVOICE_ACCENT_PRESETS } from '../constants/presets';
import { Translations } from '../i18n/translations';
import { Bill, ShopSettings } from '../types/dukaan';
import { isValidGstin } from '../utils/imei';
import { InvoiceSheet } from './InvoiceSheet';

interface Props {
  settings: ShopSettings;
  sampleBill: Bill | null;
  t: Translations;
  onSaveSettings: (next: ShopSettings, msg: string) => void;
}

const FALLBACK_SAMPLE_BILL: Bill = {
  id: 'layout_preview',
  invoiceNumber: 'DOS-1001',
  createdAt: new Date().toISOString(),
  customerName: 'Customer Name',
  customerPhone: '',
  customerAddress: '',
  customerGstin: '',
  items: [
    {
      deviceId: 'preview_dev',
      brand: 'Brand',
      model: 'Device Model',
      ram: '',
      storage: '',
      colour: '',
      imei1: '000000000000000',
      imei2: '',
      unitPrice: 0,
    },
  ],
  subtotal: 0,
  discountType: 'amount',
  discountValue: 0,
  discountAmount: 0,
  taxableAmount: 0,
  gstRate: 18,
  gstInclusive: true,
  cgstAmount: 0,
  sgstAmount: 0,
  totalGst: 0,
  grandTotal: 0,
  paymentMethod: 'upi',
  notes: '',
};

export function InvoiceSettingsView({ settings, sampleBill, t, onSaveSettings }: Props) {
  const [draft, setDraft] = useState<ShopSettings>(settings);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid PNG, JPG, or SVG image.');
      return;
    }
    if (file.size > 350 * 1024) {
      setError('Logo image must be under 350 KB (for localStorage safety).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!draft.shopName.trim()) {
      setError('Shop name is required.');
      return;
    }
    if (draft.gstin.trim() && !isValidGstin(draft.gstin)) {
      setError('GSTIN format looks invalid (expected 15-character Indian GSTIN).');
      return;
    }
    onSaveSettings(
      { ...draft, shopName: draft.shopName.trim(), gstin: draft.gstin.trim().toUpperCase() },
      'Custom invoice settings saved.'
    );
  };

  const previewBill = sampleBill || FALLBACK_SAMPLE_BILL;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Editor Column */}
      <form
        onSubmit={handleSave}
        className="no-print shadow-brutal-lg border-2 border-[#111B15] bg-white xl:col-span-5"
      >
        <div className="border-b-2 border-[#111B15] bg-[#EBF1EC] px-5 py-3">
          <h3 className="font-display text-sm font-bold tracking-[0.04em] text-[#111B15] uppercase">
            01 · {t.invoiceEditorTitle}
          </h3>
        </div>

        <div className="space-y-4 p-5">
          {/* Logo Upload */}
          <div className="flex items-center gap-4 border-b border-[#D1DFD5] pb-4">
            {draft.logoDataUrl ? (
              <img
                src={draft.logoDataUrl}
                alt="Shop logo"
                referrerPolicy="no-referrer"
                className="h-14 w-14 border-2 border-[#111B15] bg-white object-contain"
              />
            ) : (
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#111B15] text-sm font-bold text-white"
                style={{ backgroundColor: draft.accentColor }}
              >
                {(draft.shopName || 'DS').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="shadow-brutal-sm inline-flex min-h-[36px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-3 py-1.5 font-mono text-[11px] font-bold text-[#111B15] hover:bg-[#05E562]"
              >
                <Upload className="h-3.5 w-3.5" />
                {t.logoUpload}
              </button>
              {draft.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, logoDataUrl: '' }))}
                  className="inline-flex min-h-[36px] items-center gap-1 border border-rose-700 bg-rose-50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-rose-800 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.removeLogo}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.shopName} *
              </label>
              <input
                type="text"
                value={draft.shopName}
                onChange={(e) => setDraft({ ...draft, shopName: e.target.value })}
                className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.taglineLabel}
              </label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.shopPhone}
                </label>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.shopEmail}
                </label>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.shopAddress}
              </label>
              <textarea
                rows={2}
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.gstinLabel}
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={draft.gstin}
                  onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })}
                  placeholder="08ABCDE1234F1Z5"
                  className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm text-[#111B15] uppercase focus:border-[#00BA51] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.invoicePrefix}
                </label>
                <input
                  type="text"
                  maxLength={8}
                  value={draft.invoicePrefix}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      invoicePrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
                    })
                  }
                  placeholder="DOS"
                  className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm text-[#111B15] uppercase focus:border-[#00BA51] focus:outline-none"
                />
              </div>
            </div>

            {/* Invoice Style Template */}
            <div>
              <label className="mb-2 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                Invoice Design Style
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['classic', 'Classic GST'],
                    ['modern', 'Modern Banner'],
                    ['compact', 'Compact Grid'],
                  ] as const
                ).map(([id, label]) => {
                  const active = (draft.invoiceTemplate || 'classic') === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDraft({ ...draft, invoiceTemplate: id })}
                      className={`min-h-[38px] border-[1.5px] border-[#111B15] px-2 py-1.5 font-mono text-[11px] font-bold transition-colors ${
                        active
                          ? 'shadow-brutal-sm bg-[#05E562] text-[#111B15]'
                          : 'bg-[#FAFDFB] text-[#586B5F] hover:bg-[#EBF1EC] hover:text-[#111B15]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Invoice Font Style */}
            <div>
              <label className="mb-2 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                Invoice Font
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['sans', 'Clean Sans'],
                    ['serif', 'Classic Serif'],
                    ['mono', 'Bill Mono'],
                  ] as const
                ).map(([id, label]) => {
                  const active = (draft.invoiceFont || 'sans') === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDraft({ ...draft, invoiceFont: id })}
                      className={`min-h-[34px] border-[1.5px] border-[#111B15] px-2 py-1 font-mono text-[11px] font-bold transition-colors ${
                        active
                          ? 'shadow-brutal-sm bg-[#111B15] text-white'
                          : 'bg-[#FAFDFB] text-[#586B5F] hover:bg-[#EBF1EC] hover:text-[#111B15]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color Swatches */}
            <div>
              <label className="mb-2 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.accentColor}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {INVOICE_ACCENT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setDraft({ ...draft, accentColor: preset.value })}
                    className={`flex h-8 w-8 items-center justify-center border-2 ${
                      draft.accentColor === preset.value
                        ? 'shadow-brutal-sm -translate-y-0.5 border-[#111B15]'
                        : 'border-[#D1DFD5] hover:border-[#111B15]'
                    }`}
                    style={{ backgroundColor: preset.value }}
                    title={preset.name}
                    aria-label={preset.name}
                  />
                ))}
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                  className="h-8 w-10 cursor-pointer border-[1.5px] border-[#111B15] bg-[#FAFDFB] p-0.5"
                  title="Custom colour"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.warrantyPolicy}
              </label>
              <textarea
                rows={2}
                value={draft.warrantyPolicy}
                onChange={(e) => setDraft({ ...draft, warrantyPolicy: e.target.value })}
                className="w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.returnPolicy}
              </label>
              <textarea
                rows={2}
                value={draft.returnPolicy}
                onChange={(e) => setDraft({ ...draft, returnPolicy: e.target.value })}
                className="w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.footerNote}
              </label>
              <input
                type="text"
                value={draft.footerNote}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
                className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
          </div>

          {error && <p className="text-xs font-bold text-rose-700">{error}</p>}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="font-display shadow-brutal-md inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border-2 border-[#111B15] bg-[#05E562] px-5 text-sm font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white"
            >
              <Save className="h-4 w-4" />
              {t.saveInvoiceSettings}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="shadow-brutal-sm inline-flex min-h-[44px] items-center justify-center gap-2 border-[1.5px] border-[#111B15] bg-white px-4 font-mono text-xs font-bold text-[#111B15] hover:bg-[#EBF1EC]"
            >
              <Printer className="h-4 w-4" />
              {t.printSampleInvoice}
            </button>
          </div>
        </div>
      </form>

      {/* Live White-Paper Invoice Preview Column */}
      <div className="space-y-3 xl:col-span-7">
        <p className="no-print font-mono text-[11px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
          02 · {t.invoicePreviewTitle} (Print-ready A4)
        </p>
        <InvoiceSheet bill={previewBill} settings={draft} compact />
      </div>
    </div>
  );
}
