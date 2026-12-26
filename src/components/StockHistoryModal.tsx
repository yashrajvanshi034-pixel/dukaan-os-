import { Clock, X } from 'lucide-react';
import { PhoneDevice, StockHistoryEntry } from '../types/dukaan';
import { formatDateTime } from '../utils/imei';

interface Props {
  device: PhoneDevice | null;
  history: StockHistoryEntry[];
  title: string;
  closeLabel: string;
  emptyLabel: string;
  onClose: () => void;
}

export function StockHistoryModal({
  device,
  history,
  title,
  closeLabel,
  emptyLabel,
  onClose,
}: Props) {
  if (!device) return null;

  const entries = history.filter(
    (h) =>
      h.deviceId === device.id ||
      h.imei === device.imei1 ||
      (device.imei2 && h.imei === device.imei2)
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111B15]/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="shadow-brutal-lg flex max-h-[85vh] w-full max-w-lg flex-col border-2 border-[#111B15] bg-white">
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#111B15] bg-[#EBF1EC] px-6 py-4">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold tracking-[0.03em] text-[#111B15] uppercase">
              {title}
            </h3>
            <p className="mt-1 text-sm font-medium text-[#111B15]">
              {device.brand} {device.model}
              {[device.ram, device.storage, device.colour].filter(Boolean).length > 0 &&
                ` · ${[device.ram, device.storage, device.colour].filter(Boolean).join(' / ')}`}
            </p>
            <p className="mt-0.5 font-mono text-xs font-bold text-[#00BA51]">
              IMEI 1: {device.imei1}
              {device.imei2 ? ` · IMEI 2: ${device.imei2}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border-[1.5px] border-[#111B15] bg-white p-1.5 text-[#111B15] hover:bg-[#05E562]"
            aria-label={closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#586B5F]">{emptyLabel}</p>
          ) : (
            <ul className="divide-y divide-[#D1DFD5]">
              {entries.map((entry) => (
                <li key={entry.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-[#111B15]">{entry.summary}</p>
                    <span className="shrink-0 font-mono text-[11px] font-bold text-[#586B5F]">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                  {entry.details && (
                    <p className="mt-1 text-xs text-[#586B5F]">{entry.details}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end border-t-2 border-[#111B15] bg-[#FAFDFB] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="shadow-brutal-sm inline-flex min-h-[38px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-4 py-1.5 text-sm font-bold text-[#111B15] hover:bg-[#05E562]"
          >
            <Clock className="h-4 w-4" />
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
