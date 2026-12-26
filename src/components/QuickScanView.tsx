import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ScanBarcode,
  Sparkles,
  Trash2,
  ArrowRight,
  X,
} from 'lucide-react';
import {
  MODEL_SUGGESTIONS,
  POPULAR_BRANDS,
  RAM_OPTIONS,
  STORAGE_OPTIONS,
} from '../constants/presets';
import { Translations } from '../i18n/translations';
import { PendingScanItem, StockDefaults } from '../types/dukaan';
import { buildValidImei, extractImei, formatINR, isValidImei, makeId } from '../utils/imei';

interface Props {
  pending: PendingScanItem[];
  defaults: StockDefaults;
  existingInventoryImeis: Set<string>;
  t: Translations;
  onDefaultsChange: (next: StockDefaults) => void;
  onAddPending: (item: PendingScanItem) => void;
  onRemovePending: (id: string) => void;
  onRequestClearPending: () => void;
  onCommitBatch: () => void;
  onOpenFirstInSingleForm: () => void;
}

export function QuickScanView({
  pending,
  defaults,
  existingInventoryImeis,
  t,
  onDefaultsChange,
  onAddPending,
  onRemovePending,
  onRequestClearPending,
  onCommitBatch,
  onOpenFirstInSingleForm,
}: Props) {
  const [dualMode, setDualMode] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [capturedImei1, setCapturedImei1] = useState('');
  const [scanValue, setScanValue] = useState('');
  const [feedback, setFeedback] = useState<{
    text: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  const pendingImeis = useMemo(() => {
    const s = new Set<string>();
    pending.forEach((p) => {
      if (p.imei1) s.add(p.imei1);
      if (p.imei2) s.add(p.imei2);
    });
    return s;
  }, [pending]);

  const allBlockedImeis = useMemo(() => {
    const s = new Set<string>(existingInventoryImeis);
    pendingImeis.forEach((i) => s.add(i));
    return s;
  }, [existingInventoryImeis, pendingImeis]);

  const classifyPendingItem = (item: PendingScanItem) => {
    const im1Valid = isValidImei(item.imei1);
    const im2Valid = !item.imei2 || isValidImei(item.imei2);
    const duplicate =
      existingInventoryImeis.has(item.imei1) ||
      (item.imei2 ? existingInventoryImeis.has(item.imei2) : false);
    const missingDetails = !item.brand.trim() || !item.model.trim();
    if (!im1Valid || !im2Valid) return 'invalid' as const;
    if (duplicate) return 'duplicate' as const;
    if (missingDetails) return 'missing' as const;
    return 'valid' as const;
  };

  const validPendingCount = pending.filter((p) => classifyPendingItem(p) === 'valid').length;
  const issuePendingCount = pending.length - validPendingCount;

  const commitPending = (imei1: string, imei2: string, raw?: string) => {
    const newItem: PendingScanItem = {
      id: makeId(),
      brand: defaults.brand.trim() || 'Other',
      model: defaults.model.trim() || 'Custom Model',
      ram: defaults.ram.trim(),
      storage: defaults.storage.trim(),
      colour: defaults.colour.trim(),
      supplier: defaults.supplier.trim(),
      imei1,
      imei2,
      purchasePrice: Number(defaults.purchasePrice) || 0,
      sellingPrice: Number(defaults.sellingPrice) || 0,
      scannedAt: new Date().toISOString(),
      rawInput: raw,
    };
    onAddPending(newItem);
    setCapturedImei1('');
    setStep(1);
    setScanValue('');
    setFeedback({
      text: `${newItem.brand} ${newItem.model} · IMEI ${imei1}${imei2 ? ' / ' + imei2 : ''} added to pending batch.`,
      type: 'success',
    });
    inputRef.current?.focus();
  };

  const handleScanSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const raw = scanValue.trim();
    if (!raw) return;

    const { imei, extractedFromDirty } = extractImei(raw);

    if (!isValidImei(imei)) {
      setFeedback({
        text: `${t.invalidImei}: "${raw}" (${imei.length}/15 digits). Please check all 15 digits.`,
        type: 'error',
      });
      inputRef.current?.select();
      return;
    }

    if (allBlockedImeis.has(imei)) {
      setFeedback({
        text: `${t.duplicateImei}: ${imei}`,
        type: 'error',
      });
      setScanValue('');
      inputRef.current?.focus();
      return;
    }

    if (step === 1) {
      if (dualMode) {
        setCapturedImei1(imei);
        setStep(2);
        setScanValue('');
        setFeedback({
          text: extractedFromDirty
            ? `${t.extractedNotice} ${imei}. ${t.stepWaitingImei2}`
            : t.stepWaitingImei2,
          type: 'info',
        });
        inputRef.current?.focus();
      } else {
        commitPending(imei, '', extractedFromDirty ? raw : undefined);
      }
      return;
    }

    if (imei === capturedImei1) {
      setFeedback({
        text: t.validationSameImei,
        type: 'error',
      });
      setScanValue('');
      inputRef.current?.focus();
      return;
    }

    commitPending(capturedImei1, imei, extractedFromDirty ? raw : undefined);
  };

  const handleFillDemo = () => {
    const random14 = '35' + String(Math.floor(100000000000 + Math.random() * 899999999999));
    setScanValue(buildValidImei(random14));
    inputRef.current?.focus();
  };

  const previewExtract = scanValue.trim() ? extractImei(scanValue) : null;
  const modelChoices = MODEL_SUGGESTIONS[defaults.brand] || [];

  return (
    <div className="space-y-6">
      {/* Device Defaults Bar */}
      <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111B15] bg-white px-5 py-3.5">
          <div>
            <h3 className="font-display text-lg font-bold tracking-[0.03em] text-[#111B15] uppercase">
              {t.deviceDefaultsTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#586B5F]">{t.quickScanSubtitle}</p>
          </div>
          <label className="shadow-brutal-sm inline-flex min-h-[36px] cursor-pointer items-center gap-2 border-[1.5px] border-[#111B15] bg-[#F4FBF6] px-3 py-1 font-mono text-[11px] font-bold text-[#111B15]">
            <input
              type="checkbox"
              checked={dualMode}
              onChange={(e) => {
                setDualMode(e.target.checked);
                setStep(1);
                setCapturedImei1('');
                inputRef.current?.focus();
              }}
              className="h-3.5 w-3.5 accent-[#111B15]"
            />
            {t.dualImeiMode}
          </label>
        </div>

        <div className="p-5">
          <div className="mb-3.5 flex flex-wrap gap-1.5">
            {POPULAR_BRANDS.slice(0, 8).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => onDefaultsChange({ ...defaults, brand: b })}
                className={`border-[1.5px] border-[#111B15] px-2.5 py-1 text-xs font-bold ${
                  defaults.brand === b
                    ? 'shadow-brutal-sm bg-[#05E562] text-[#111B15]'
                    : 'bg-white text-[#111B15] hover:bg-[#F0FAF3]'
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.brand}
              </label>
              <input
                type="text"
                value={defaults.brand}
                onChange={(e) => onDefaultsChange({ ...defaults, brand: e.target.value })}
                placeholder="Samsung"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.model}
              </label>
              <input
                type="text"
                list="quickscan-models"
                value={defaults.model}
                onChange={(e) => onDefaultsChange({ ...defaults, model: e.target.value })}
                placeholder="Galaxy A55 5G"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
              <datalist id="quickscan-models">
                {modelChoices.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.ram}
                </label>
                <select
                  value={defaults.ram}
                  onChange={(e) => onDefaultsChange({ ...defaults, ram: e.target.value })}
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-2 font-mono text-xs font-bold text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                >
                  {RAM_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.storage}
                </label>
                <select
                  value={defaults.storage}
                  onChange={(e) => onDefaultsChange({ ...defaults, storage: e.target.value })}
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-2 font-mono text-xs font-bold text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                >
                  {STORAGE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.colour}
              </label>
              <input
                type="text"
                value={defaults.colour}
                onChange={(e) => onDefaultsChange({ ...defaults, colour: e.target.value })}
                placeholder="Black"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.supplier}
              </label>
              <input
                type="text"
                value={defaults.supplier}
                onChange={(e) => onDefaultsChange({ ...defaults, supplier: e.target.value })}
                placeholder="Distributor"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.purchasePrice}
              </label>
              <input
                type="number"
                min="0"
                value={defaults.purchasePrice || ''}
                onChange={(e) =>
                  onDefaultsChange({ ...defaults, purchasePrice: Number(e.target.value) || 0 })
                }
                placeholder="25000"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.sellingPrice}
              </label>
              <input
                type="number"
                min="0"
                value={defaults.sellingPrice || ''}
                onChange={(e) =>
                  onDefaultsChange({ ...defaults, sellingPrice: Number(e.target.value) || 0 })
                }
                placeholder="28999"
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Scanner Panel */}
      <section className="shadow-brutal-lg border-2 border-[#111B15] bg-[#F4FBF6] p-6">
        <div className="flex flex-col items-center justify-between gap-6 lg:flex-row">
          <div className="flex items-center gap-4">
            <div className="shadow-brutal-sm flex h-14 w-14 shrink-0 items-center justify-center border-2 border-[#111B15] bg-[#05E562] text-[#111B15]">
              <ScanBarcode className="h-7 w-7" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold tracking-[0.03em] text-[#111B15] uppercase">
                {step === 1 ? t.scannerReady : t.scanImei2Label}
              </h3>
              <p className="mt-0.5 text-sm text-[#586B5F]">
                {step === 1 ? t.scannerHint : `${t.imei1}: ${capturedImei1}`}
              </p>
            </div>
          </div>

          <div className="shadow-brutal-sm border-2 border-[#111B15] bg-white px-5 py-2 text-center">
            <p className="font-display text-3xl leading-none font-bold tabular-nums text-[#111B15]">
              {pending.length}
            </p>
            <p className="mt-1 font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
              {t.pendingPhonesCount}
            </p>
          </div>
        </div>

        <form onSubmit={handleScanSubmit} className="mt-5">
          <label className="mb-1.5 flex items-center justify-between font-mono text-[10.5px] font-bold tracking-[0.06em] text-[#586B5F] uppercase">
            <span>{step === 1 ? t.scanImei1Label : t.scanImei2Label}</span>
            <button
              type="button"
              onClick={handleFillDemo}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#00BA51] underline hover:text-[#111B15] normal-case"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.fillDemoScan}
            </button>
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              ref={inputRef}
              type="text"
              inputMode="text"
              value={scanValue}
              onChange={(e) => setScanValue(e.target.value)}
              placeholder="Scan barcode or type 15-digit IMEI (e.g. IMEI:356938035643809)"
              className="min-h-[50px] flex-1 border-2 border-[#111B15] bg-white px-4 font-mono text-base font-bold tabular-nums text-[#111B15] placeholder:font-normal placeholder:text-[#586B5F] focus:border-[#00BA51]"
              autoFocus
            />
            <button
              type="submit"
              className="font-display shadow-brutal min-h-[50px] border-2 border-[#111B15] bg-[#05E562] px-6 text-base font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white whitespace-nowrap"
            >
              {t.addScannedBtn}
            </button>
            {step === 2 && (
              <button
                type="button"
                onClick={() => commitPending(capturedImei1, '')}
                className="shadow-brutal-sm min-h-[50px] border-2 border-[#111B15] bg-white px-4 font-mono text-xs font-bold text-[#111B15] uppercase hover:bg-[#F0FAF3] whitespace-nowrap"
              >
                {t.skipImei2}
              </button>
            )}
          </div>

          {previewExtract && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
              <span className="font-bold text-[#586B5F]">
                Extracted: {previewExtract.imei || '—'} ({previewExtract.imei.length}/15)
              </span>
              {previewExtract.extractedFromDirty && previewExtract.imei.length === 15 && (
                <span className="font-bold text-[#111B15]">Auto-extracted from barcode</span>
              )}
              {previewExtract.imei.length === 15 && (
                <span
                  className={`font-bold uppercase ${
                    !isValidImei(previewExtract.imei)
                      ? 'text-amber-700'
                      : allBlockedImeis.has(previewExtract.imei)
                      ? 'text-rose-700'
                      : 'text-[#00BA51]'
                  }`}
                >
                  {!isValidImei(previewExtract.imei)
                    ? t.invalidImei
                    : allBlockedImeis.has(previewExtract.imei)
                    ? t.duplicateImei
                    : t.validImei}
                </span>
              )}
            </div>
          )}
        </form>

        {feedback && (
          <div
            className={`mt-4 flex items-start gap-2 border-[1.5px] px-3.5 py-2.5 text-sm font-bold ${
              feedback.type === 'success'
                ? 'border-[#111B15] bg-[#05E562] text-[#111B15]'
                : feedback.type === 'error'
                ? 'border-rose-700 bg-rose-50 text-rose-800'
                : 'border-[#111B15] bg-white text-[#111B15]'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      {/* Pending Stock Batch Table */}
      <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111B15] bg-white px-5 py-3.5">
          <div>
            <h3 className="font-display text-lg font-bold tracking-[0.03em] text-[#111B15] uppercase">
              {t.pendingBatchTitle}
            </h3>
            <p className="mt-0.5 font-mono text-[11px] font-bold text-[#586B5F]">
              {validPendingCount} valid
              {issuePendingCount > 0 ? ` · ${issuePendingCount} needs attention` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {pending.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onRequestClearPending}
                  className="shadow-brutal-sm min-h-[38px] border-[1.5px] border-[#111B15] bg-white px-3.5 font-mono text-[11px] font-bold text-[#111B15] uppercase hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap"
                >
                  {t.clearBatch}
                </button>
                <button
                  type="button"
                  onClick={onOpenFirstInSingleForm}
                  className="shadow-brutal-sm min-h-[38px] border-[1.5px] border-[#111B15] bg-white px-3.5 font-mono text-[11px] font-bold text-[#111B15] uppercase hover:bg-[#F0FAF3] whitespace-nowrap"
                >
                  {t.useFirstInForm}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  disabled={validPendingCount === 0}
                  className="font-display shadow-brutal inline-flex min-h-[38px] items-center gap-1.5 border-2 border-[#111B15] bg-[#05E562] px-4 text-sm font-bold tracking-[0.03em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white disabled:opacity-45 whitespace-nowrap"
                >
                  {t.reviewAndSaveBatch} ({validPendingCount})
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
                <th className="px-5 py-2.5">Device</th>
                <th className="px-4 py-2.5">
                  {t.imei1} / {t.imei2}
                </th>
                <th className="px-4 py-2.5 text-right">{t.purchasePrice}</th>
                <th className="px-4 py-2.5 text-right">{t.sellingPrice}</th>
                <th className="px-4 py-2.5">{t.status}</th>
                <th className="px-5 py-2.5 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D1DFD5]">
              {pending.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#586B5F]">
                    {t.pendingEmpty}
                  </td>
                </tr>
              ) : (
                pending.map((item) => {
                  const status = classifyPendingItem(item);
                  return (
                    <tr key={item.id} className="hover:bg-[#F0FAF3]">
                      <td className="px-5 py-3">
                        <p className="font-bold text-[#111B15]">
                          {item.brand} {item.model}
                        </p>
                        <p className="text-xs text-[#586B5F]">
                          {[item.ram, item.storage, item.colour].filter(Boolean).join(' · ') || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <p className="font-bold text-[#00BA51]">{item.imei1}</p>
                        {item.imei2 && <p className="text-[#586B5F]">{item.imei2}</p>}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#586B5F]">
                        {formatINR(item.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#111B15]">
                        {formatINR(item.sellingPrice)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] font-bold uppercase">
                        <span
                          className={
                            status === 'valid'
                              ? 'text-[#00BA51]'
                              : status === 'duplicate'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }
                        >
                          {status === 'valid'
                            ? t.validImei
                            : status === 'duplicate'
                            ? t.duplicateImei
                            : status === 'invalid'
                            ? t.invalidImei
                            : 'Needs Model'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onRemovePending(item.id)}
                          className="border border-transparent p-2 text-[#111B15] hover:border-rose-700 hover:bg-rose-50 hover:text-rose-700"
                          title={t.delete}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Review & Save Confirmation Modal */}
      {showReviewModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111B15]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="shadow-brutal-lg w-full max-w-lg border-2 border-[#111B15] bg-white p-6">
            <div className="flex items-start justify-between gap-3 border-b-2 border-[#111B15] pb-3">
              <div>
                <h3 className="font-display text-xl font-bold tracking-[0.02em] text-[#111B15] uppercase">
                  {t.batchSaveModalTitle}
                </h3>
                <p className="mt-1 text-sm text-[#586B5F]">
                  {validPendingCount} valid device(s) will be added to live Stock Management and logged in Stock History.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="border-[1.5px] border-[#111B15] bg-white p-1.5 text-[#111B15] hover:bg-[#05E562]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-56 divide-y divide-[#D1DFD5] overflow-y-auto border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-4">
              {pending
                .filter((p) => classifyPendingItem(p) === 'valid')
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#111B15]">
                        {p.brand} {p.model}
                      </p>
                      <p className="font-mono font-bold text-[#00BA51]">{p.imei1}</p>
                    </div>
                    <p className="font-mono font-bold tabular-nums text-[#111B15]">
                      {formatINR(p.sellingPrice)}
                    </p>
                  </div>
                ))}
            </div>

            <div className="mt-4 flex justify-between border-[1.5px] border-[#111B15] bg-[#F4FBF6] px-4 py-3 text-sm font-bold">
              <span className="text-[#586B5F]">Total Batch Purchase Value</span>
              <span className="font-mono tabular-nums text-[#111B15]">
                {formatINR(
                  pending
                    .filter((p) => classifyPendingItem(p) === 'valid')
                    .reduce((sum, p) => sum + p.purchasePrice, 0)
                )}
              </span>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="shadow-brutal-sm min-h-[42px] border-[1.5px] border-[#111B15] bg-white px-4 text-sm font-bold text-[#111B15] hover:bg-[#F0FAF3]"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onCommitBatch();
                  setShowReviewModal(false);
                }}
                className="font-display shadow-brutal min-h-[42px] border-2 border-[#111B15] bg-[#05E562] px-5 text-sm font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white"
              >
                {t.batchSaveConfirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
