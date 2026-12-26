import { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ConfirmOptions } from '../types/dukaan';

interface Props {
  options: ConfirmOptions | null;
  onClose: () => void;
  defaultCancelLabel: string;
}

export function ConfirmDialog({ options, onClose, defaultCancelLabel }: Props) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (options) setReason('');
  }, [options]);

  if (!options) return null;

  const isDanger = options.variant === 'danger';
  const canConfirm = !options.requireReason || reason.trim().length >= 3;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111B15]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="shadow-brutal-lg w-full max-w-md border-2 border-[#111B15] bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border-[1.5px] border-[#111B15] ${
                isDanger ? 'bg-rose-600 text-white' : 'bg-[#05E562] text-[#111B15]'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="font-display text-lg font-bold tracking-[0.02em] text-[#111B15] uppercase"
              >
                {options.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#586B5F]">
                {options.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border-[1.5px] border-[#111B15] bg-white p-1.5 text-[#111B15] hover:bg-[#F0FAF3]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {options.requireReason && (
          <div className="mt-4">
            <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
              Reason (required)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={options.reasonPlaceholder || 'Enter reason...'}
              rows={2}
              className="w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2 text-sm text-[#111B15] focus:border-[#00BA51] focus:bg-white"
              autoFocus
            />
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="shadow-brutal-sm min-h-[42px] border-[1.5px] border-[#111B15] bg-white px-4 py-2 text-sm font-bold text-[#111B15] hover:bg-[#F0FAF3] whitespace-nowrap shrink-0"
          >
            {options.cancelLabel || defaultCancelLabel}
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => {
              options.onConfirm(reason.trim() || undefined);
              onClose();
            }}
            className={`font-display shadow-brutal min-h-[42px] border-2 border-[#111B15] px-5 py-2 text-sm font-bold tracking-[0.04em] uppercase whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45 ${
              isDanger
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-[#05E562] text-[#111B15] hover:bg-[#00BA51] hover:text-white'
            }`}
          >
            {options.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
