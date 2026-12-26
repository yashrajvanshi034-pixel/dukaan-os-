import { useEffect, useState } from 'react';
import { X, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import {
  COLOUR_OPTIONS,
  MODEL_SUGGESTIONS,
  POPULAR_BRANDS,
  RAM_OPTIONS,
  STORAGE_OPTIONS,
} from '../constants/presets';
import { Translations } from '../i18n/translations';
import { PendingScanItem, PhoneDevice } from '../types/dukaan';
import { buildValidImei, extractImei, isValidImei } from '../utils/imei';

export type AddStockMode = 'single' | 'bulk';

interface Props {
  open: boolean;
  initialMode: AddStockMode;
  prefill?: Partial<
    Pick<
      PhoneDevice,
      | 'brand'
      | 'model'
      | 'ram'
      | 'storage'
      | 'colour'
      | 'supplier'
      | 'purchasePrice'
      | 'sellingPrice'
      | 'imei1'
      | 'imei2'
    >
  > | null;
  pending: PendingScanItem[];
  existingImeis: Set<string>;
  t: Translations;
  onClose: () => void;
  onSaveSingle: (record: {
    brand: string;
    model: string;
    ram: string;
    storage: string;
    colour: string;
    supplier: string;
    purchasePrice: number;
    sellingPrice: number;
    imei1: string;
    imei2: string;
    consumePendingImei?: string;
  }) => void;
  onStageBulk: (items: PendingScanItem[]) => void;
}

export function AddStockModal({
  open,
  initialMode,
  prefill,
  pending,
  existingImeis,
  t,
  onClose,
  onSaveSingle,
  onStageBulk,
}: Props) {
  const [mode, setMode] = useState<AddStockMode>(initialMode);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [ram, setRam] = useState('8GB');
  const [storage, setStorage] = useState('128GB');
  const [colour, setColour] = useState('Black');
  const [supplier, setSupplier] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [error, setError] = useState('');
  const [bulkSummary, setBulkSummary] = useState<{
    valid: Array<{ imei1: string; imei2: string }>;
    errors: string[];
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setBrand(prefill?.brand || '');
    setModel(prefill?.model || '');
    setRam(prefill?.ram || '8GB');
    setStorage(prefill?.storage || '128GB');
    setColour(prefill?.colour || 'Black');
    setSupplier(prefill?.supplier || '');
    setPurchasePrice(prefill?.purchasePrice ? String(prefill.purchasePrice) : '');
    setSellingPrice(prefill?.sellingPrice ? String(prefill.sellingPrice) : '');
    setImei1(prefill?.imei1 || '');
    setImei2(prefill?.imei2 || '');
    setBulkText('');
    setError('');
    setBulkSummary(null);
  }, [open, initialMode, prefill]);

  if (!open) return null;

  const modelChoices = MODEL_SUGGESTIONS[brand] || [];

  const handleUsePending = () => {
    if (pending.length === 0) {
      setError('No pending scanned phone available.');
      return;
    }
    const p = pending[0];
    if (!p) return;
    setMode('single');
    setBrand(p.brand);
    setModel(p.model);
    if (p.ram) setRam(p.ram);
    if (p.storage) setStorage(p.storage);
    if (p.colour) setColour(p.colour);
    if (p.supplier) setSupplier(p.supplier);
    if (p.purchasePrice > 0) setPurchasePrice(String(p.purchasePrice));
    if (p.sellingPrice > 0) setSellingPrice(String(p.sellingPrice));
    setImei1(p.imei1);
    setImei2(p.imei2 || '');
    setError('');
  };

  const handleFillDemoImei = () => {
    const random14 = '35' + String(Math.floor(100000000000 + Math.random() * 899999999999));
    setImei1(buildValidImei(random14));
    setError('');
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const b = brand.trim();
    const m = model.trim();
    const pPrice = Number(purchasePrice);
    const sPrice = Number(sellingPrice);
    const cleanImei1 = extractImei(imei1).imei;
    const cleanImei2 = imei2.trim() ? extractImei(imei2).imei : '';

    if (!b || !m) {
      setError(t.validationBrandModel);
      return;
    }
    if (
      !Number.isFinite(pPrice) ||
      pPrice < 0 ||
      purchasePrice.trim() === '' ||
      !Number.isFinite(sPrice) ||
      sPrice < 0 ||
      sellingPrice.trim() === ''
    ) {
      setError(t.validationPrice);
      return;
    }
    if (!isValidImei(cleanImei1)) {
      setError(t.validationImei1);
      return;
    }
    if (cleanImei2 && !isValidImei(cleanImei2)) {
      setError(t.validationImei2);
      return;
    }
    if (cleanImei2 && cleanImei1 === cleanImei2) {
      setError(t.validationSameImei);
      return;
    }
    if (existingImeis.has(cleanImei1) || (cleanImei2 && existingImeis.has(cleanImei2))) {
      setError(t.validationDuplicateImei);
      return;
    }

    onSaveSingle({
      brand: b,
      model: m,
      ram: ram.trim(),
      storage: storage.trim(),
      colour: colour.trim(),
      supplier: supplier.trim(),
      purchasePrice: pPrice,
      sellingPrice: sPrice,
      imei1: cleanImei1,
      imei2: cleanImei2,
      consumePendingImei: pending.some((p) => p.imei1 === cleanImei1) ? cleanImei1 : undefined,
    });
    onClose();
  };

  const parseBulkLines = () => {
    setError('');
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setError('Paste at least one IMEI line.');
      setBulkSummary(null);
      return null;
    }

    const seenInBatch = new Set<string>();
    const valid: Array<{ imei1: string; imei2: string }> = [];
    const errors: string[] = [];

    lines.forEach((line, idx) => {
      const parts = line
        .split(/[,\t|]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      const im1 = extractImei(parts[0] || '').imei;
      const im2 = parts[1] ? extractImei(parts[1]).imei : '';

      if (!isValidImei(im1)) {
        errors.push(`Line ${idx + 1}: Invalid IMEI 1 (${parts[0]})`);
        return;
      }
      if (im2 && !isValidImei(im2)) {
        errors.push(`Line ${idx + 1}: Invalid IMEI 2 (${parts[1]})`);
        return;
      }
      if (im2 && im1 === im2) {
        errors.push(`Line ${idx + 1}: IMEI 1 and IMEI 2 are identical`);
        return;
      }
      if (existingImeis.has(im1) || seenInBatch.has(im1)) {
        errors.push(`Line ${idx + 1}: Duplicate IMEI ${im1}`);
        return;
      }
      if (im2 && (existingImeis.has(im2) || seenInBatch.has(im2))) {
        errors.push(`Line ${idx + 1}: Duplicate IMEI 2 ${im2}`);
        return;
      }
      seenInBatch.add(im1);
      if (im2) seenInBatch.add(im2);
      valid.push({ imei1: im1, imei2: im2 });
    });

    const summary = { valid, errors };
    setBulkSummary(summary);
    return summary;
  };

  const handleBulkStage = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const b = brand.trim();
    const m = model.trim();
    const pPrice = Number(purchasePrice);
    const sPrice = Number(sellingPrice);

    if (!b || !m) {
      setError(t.validationBrandModel);
      return;
    }
    if (
      !Number.isFinite(pPrice) ||
      pPrice < 0 ||
      purchasePrice.trim() === '' ||
      !Number.isFinite(sPrice) ||
      sPrice < 0 ||
      sellingPrice.trim() === ''
    ) {
      setError(t.validationPrice);
      return;
    }

    const result = parseBulkLines();
    if (!result || result.valid.length === 0) {
      setError('No valid IMEI rows found to stage.');
      return;
    }

    const now = new Date().toISOString();
    const staged: PendingScanItem[] = result.valid.map((pair) => ({
      id: 'pend_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36),
      brand: b,
      model: m,
      ram: ram.trim(),
      storage: storage.trim(),
      colour: colour.trim(),
      supplier: supplier.trim(),
      imei1: pair.imei1,
      imei2: pair.imei2,
      purchasePrice: pPrice,
      sellingPrice: sPrice,
      scannedAt: now,
    }));

    onStageBulk(staged);
    onClose();
  };

  const handleAddSampleBulk = () => {
    const base = 35782010000000 + Math.floor(Math.random() * 80000);
    const sampleLines = [0, 1, 2].map((i) => buildValidImei(String(base + i))).join('\n');
    setBulkText((prev) => (prev.trim() ? prev.trim() + '\n' + sampleLines : sampleLines));
    setBulkSummary(null);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111B15]/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="shadow-brutal-lg flex max-h-[92vh] w-full max-w-2xl flex-col border-2 border-[#111B15] bg-white">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#111B15] bg-[#EBF1EC] px-6 py-4">
          <div className="flex items-center gap-4">
            <h3 className="font-display text-xl font-bold tracking-[0.03em] text-[#111B15] uppercase">
              {mode === 'single' ? t.singleAddTitle : t.bulkAddTitle}
            </h3>
            <div className="shadow-brutal-sm flex items-center border-[1.5px] border-[#111B15] bg-white p-[2px]">
              <button
                type="button"
                onClick={() => {
                  setMode('single');
                  setError('');
                }}
                className={`px-3 py-1 font-mono text-[11px] font-bold whitespace-nowrap ${
                  mode === 'single' ? 'bg-[#111B15] text-white' : 'text-[#586B5F] hover:text-[#111B15]'
                }`}
              >
                Single
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('bulk');
                  setError('');
                }}
                className={`px-3 py-1 font-mono text-[11px] font-bold whitespace-nowrap ${
                  mode === 'bulk' ? 'bg-[#111B15] text-white' : 'text-[#586B5F] hover:text-[#111B15]'
                }`}
              >
                Bulk
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border-[1.5px] border-[#111B15] bg-white p-1.5 text-[#111B15] hover:bg-[#05E562]"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={mode === 'single' ? handleSingleSubmit : handleBulkStage}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
        >
          {mode === 'single' && pending.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-[1.5px] border-dashed border-[#00BA51] bg-[#F4FBF6] px-4 py-3 text-sm font-medium text-[#111B15]">
              <span>{pending.length} scanned phone(s) waiting in Pending Batch.</span>
              <button
                type="button"
                onClick={handleUsePending}
                className="shadow-brutal-sm min-h-[34px] border-[1.5px] border-[#111B15] bg-[#05E562] px-3 py-1 font-mono text-[11px] font-bold text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white whitespace-nowrap"
              >
                {t.usePendingScan}
              </button>
            </div>
          )}

          {/* Brand Quick Select */}
          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
              {t.brand} *
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {POPULAR_BRANDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrand(b)}
                  className={`border-[1.5px] border-[#111B15] px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                    brand === b
                      ? 'shadow-brutal-sm bg-[#05E562] text-[#111B15]'
                      : 'bg-white text-[#111B15] hover:bg-[#F0FAF3]'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Samsung, Apple, Vivo..."
              className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
            />
          </div>

          {/* Model */}
          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
              {t.model} *
            </label>
            {modelChoices.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {modelChoices.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModel(m)}
                    className={`border-[1.5px] border-[#111B15] px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                      model === m
                        ? 'bg-[#111B15] text-white'
                        : 'bg-[#FAFDFB] text-[#111B15] hover:bg-[#F0FAF3]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Galaxy A55 5G, iPhone 16..."
              className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
            />
          </div>

          {/* RAM & Storage */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.ram}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {RAM_OPTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRam(r)}
                    className={`min-h-[34px] border-[1.5px] border-[#111B15] px-2.5 font-mono text-xs font-bold ${
                      ram === r
                        ? 'bg-[#05E562] text-[#111B15]'
                        : 'bg-white text-[#111B15] hover:bg-[#F0FAF3]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.storage}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STORAGE_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStorage(s)}
                    className={`min-h-[34px] border-[1.5px] border-[#111B15] px-2.5 font-mono text-xs font-bold ${
                      storage === s
                        ? 'bg-[#05E562] text-[#111B15]'
                        : 'bg-white text-[#111B15] hover:bg-[#F0FAF3]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Colour & Supplier */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.colour}
              </label>
              <input
                type="text"
                value={colour}
                onChange={(e) => setColour(e.target.value)}
                list="dukaan-colours"
                placeholder="Navy Blue"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
              <datalist id="dukaan-colours">
                {COLOUR_OPTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.supplier} ({t.optional})
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Distributor name"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
          </div>

          {/* Prices */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.purchasePrice} *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="25000"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.sellingPrice} *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="28999"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
          </div>

          {/* Single IMEI or Bulk textarea */}
          {mode === 'single' ? (
            <div className="grid grid-cols-1 gap-4 border-t-2 border-[#111B15] pt-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                    {t.imei1} *
                  </label>
                  <button
                    type="button"
                    onClick={handleFillDemoImei}
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#00BA51] hover:text-[#111B15]"
                  >
                    <Sparkles className="h-3 w-3" />
                    Demo
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={32}
                  value={imei1}
                  onChange={(e) => setImei1(e.target.value)}
                  placeholder="15-digit IMEI 1"
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                />
                {imei1.trim() && (
                  <p
                    className={`mt-1 font-mono text-xs font-bold ${
                      isValidImei(extractImei(imei1).imei)
                        ? existingImeis.has(extractImei(imei1).imei)
                          ? 'text-rose-700'
                          : 'text-[#00BA51]'
                        : 'text-amber-700'
                    }`}
                  >
                    {extractImei(imei1).imei.length}/15 ·{' '}
                    {isValidImei(extractImei(imei1).imei)
                      ? existingImeis.has(extractImei(imei1).imei)
                        ? t.duplicateImei
                        : t.validImei
                      : t.invalidImei}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.imei2} ({t.optional})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={32}
                  value={imei2}
                  onChange={(e) => setImei2(e.target.value)}
                  placeholder="15-digit IMEI 2"
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                />
              </div>
            </div>
          ) : (
            <div className="border-t-2 border-[#111B15] pt-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  IMEI List (1 per line)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddSampleBulk}
                    className="font-mono text-[11px] font-bold text-[#00BA51] hover:text-[#111B15]"
                  >
                    + 3 Demo IMEIs
                  </button>
                  <button
                    type="button"
                    onClick={parseBulkLines}
                    className="font-mono text-[11px] font-bold text-[#111B15] underline"
                  >
                    Validate Lines
                  </button>
                </div>
              </div>
              <p className="mb-2 text-xs text-[#586B5F]">{t.bulkImeiHelp}</p>
              <textarea
                rows={5}
                value={bulkText}
                onChange={(e) => {
                  setBulkText(e.target.value);
                  setBulkSummary(null);
                }}
                placeholder={t.bulkImeiPlaceholder}
                className="w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2 font-mono text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
              {bulkSummary && (
                <div className="mt-3 space-y-1.5 border-[1.5px] border-[#111B15] bg-[#F4FBF6] p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#00BA51]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{bulkSummary.valid.length} valid line(s) ready</span>
                  </div>
                  {bulkSummary.errors.length > 0 && (
                    <div className="space-y-0.5 font-medium text-rose-700">
                      {bulkSummary.errors.map((err, i) => (
                        <p key={i}>{err}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 border-[1.5px] border-rose-700 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 border-t-2 border-[#111B15] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="shadow-brutal-sm min-h-[42px] border-[1.5px] border-[#111B15] bg-white px-5 text-sm font-bold text-[#111B15] hover:bg-[#F0FAF3]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="font-display shadow-brutal min-h-[42px] border-2 border-[#111B15] bg-[#05E562] px-6 text-sm font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white"
            >
              {mode === 'single' ? t.saveStockNow : t.stageToPending}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
