import { useMemo, useState } from 'react';
import {
  Archive,
  Clock,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { DeviceStatus, PhoneDevice } from '../types/dukaan';
import { formatINR } from '../utils/imei';

interface Props {
  devices: PhoneDevice[];
  t: Translations;
  onOpenAddSingle: () => void;
  onOpenAddBulk: () => void;
  onOpenQuickScan: () => void;
  onViewHistory: (device: PhoneDevice) => void;
  onRequestArchive: (device: PhoneDevice) => void;
  onRequestRestore: (device: PhoneDevice) => void;
  onUpdatePrice: (deviceId: string, purchasePrice: number, sellingPrice: number) => void;
}

export function StockView({
  devices,
  t,
  onOpenAddSingle,
  onOpenAddBulk,
  onOpenQuickScan,
  onViewHistory,
  onRequestArchive,
  onRequestRestore,
  onUpdatePrice,
}: Props) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DeviceStatus>('available');
  const [brandFilter, setBrandFilter] = useState('all');
  const [editingDevice, setEditingDevice] = useState<PhoneDevice | null>(null);
  const [editPurchase, setEditPurchase] = useState('');
  const [editSelling, setEditSelling] = useState('');
  const [editError, setEditError] = useState('');

  const brands = useMemo(() => {
    const set = new Set<string>();
    devices.forEach((d) => {
      if (d.brand) set.add(d.brand);
    });
    return Array.from(set).sort();
  }, [devices]);

  const counts = useMemo(() => {
    return {
      all: devices.length,
      available: devices.filter((d) => d.status === 'available').length,
      sold: devices.filter((d) => d.status === 'sold').length,
      archived: devices.filter((d) => d.status === 'archived').length,
    };
  }, [devices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices
      .filter((d) => {
        if (statusFilter !== 'all' && d.status !== statusFilter) return false;
        if (brandFilter !== 'all' && d.brand !== brandFilter) return false;
        if (!q) return true;
        return [d.brand, d.model, d.imei1, d.imei2, d.colour, d.supplier, d.ram, d.storage]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  }, [devices, search, statusFilter, brandFilter]);

  const startEdit = (device: PhoneDevice) => {
    setEditingDevice(device);
    setEditPurchase(String(device.purchasePrice));
    setEditSelling(String(device.sellingPrice));
    setEditError('');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDevice) return;
    const p = Number(editPurchase);
    const s = Number(editSelling);
    if (!Number.isFinite(p) || p < 0 || !Number.isFinite(s) || s < 0) {
      setEditError(t.validationPrice);
      return;
    }
    onUpdatePrice(editingDevice.id, p, s);
    setEditingDevice(null);
  };

  return (
    <div className="space-y-5">
      {/* Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAddSingle}
            className="font-display shadow-brutal inline-flex min-h-[42px] items-center gap-2 border-2 border-[#111B15] bg-[#05E562] px-4 py-2 text-sm font-bold tracking-[0.03em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {t.addSingleStock}
          </button>
          <button
            type="button"
            onClick={onOpenAddBulk}
            className="shadow-brutal-sm inline-flex min-h-[42px] items-center gap-2 border-[1.5px] border-[#111B15] bg-white px-4 py-2 font-mono text-xs font-bold text-[#111B15] uppercase hover:bg-[#05E562] whitespace-nowrap"
          >
            <Layers className="h-3.5 w-3.5" />
            {t.addBulkStock}
          </button>
          <button
            type="button"
            onClick={onOpenQuickScan}
            className="shadow-brutal-sm inline-flex min-h-[42px] items-center gap-2 border-[1.5px] border-[#111B15] bg-white px-4 py-2 font-mono text-xs font-bold text-[#111B15] uppercase hover:bg-[#05E562] whitespace-nowrap"
          >
            <ScanBarcode className="h-3.5 w-3.5" />
            QuickScan
          </button>
        </div>
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#586B5F]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#00BA51]" />
          <span>{t.neverSilentDeleteNote}</span>
        </p>
      </div>

      {/* Filters & Table Card */}
      <div className="shadow-brutal-lg border-2 border-[#111B15] bg-white">
        <div className="flex flex-col gap-3 border-b-2 border-[#111B15] bg-[#F4FBF6] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#586B5F]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.stockSearchPlaceholder}
              className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-white pl-9 pr-3 font-mono text-xs text-[#111B15] placeholder:text-[#586B5F] focus:border-[#00BA51]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="min-h-[40px] border-[1.5px] border-[#111B15] bg-white px-3 font-mono text-xs font-bold text-[#111B15] focus:border-[#00BA51]"
            >
              <option value="all">{t.allBrands}</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <div className="shadow-brutal-sm flex items-center border-2 border-[#111B15] bg-white p-[2px]">
              {(['all', 'available', 'sold', 'archived'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`min-h-[32px] px-3 font-mono text-[11px] font-bold whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-[#111B15] text-white'
                      : 'text-[#586B5F] hover:text-[#111B15]'
                  }`}
                >
                  {t[status]} ({counts[status]})
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-[1.5px] border-[#111B15] bg-white font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
                <th className="px-5 py-3">Device</th>
                <th className="px-4 py-3">
                  {t.imei1} / {t.imei2}
                </th>
                <th className="px-4 py-3">{t.supplier}</th>
                <th className="px-4 py-3 text-right">{t.purchasePrice}</th>
                <th className="px-4 py-3 text-right">{t.sellingPrice}</th>
                <th className="px-4 py-3">{t.status}</th>
                <th className="px-5 py-3 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D1DFD5]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-[#586B5F]">
                    {t.noStockFound}
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F0FAF3]">
                    <td className="px-5 py-3">
                      <p className="font-bold text-[#111B15]">
                        {d.brand} {d.model}
                      </p>
                      <p className="mt-0.5 text-xs text-[#586B5F]">
                        {[d.ram, d.storage, d.colour].filter(Boolean).join(' · ') || 'Standard'}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      <p className="font-bold text-[#00BA51]">{d.imei1}</p>
                      {d.imei2 && <p className="text-[#586B5F]">{d.imei2}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#586B5F]">{d.supplier || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#586B5F]">
                      {formatINR(d.purchasePrice)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#111B15]">
                      {formatINR(d.sellingPrice)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] font-bold uppercase">
                      <span
                        className={
                          d.status === 'available'
                            ? 'text-[#00BA51]'
                            : d.status === 'sold'
                            ? 'text-[#111B15]'
                            : 'text-[#586B5F]'
                        }
                      >
                        {t[d.status]}
                      </span>
                      {d.archivedReason && (
                        <p className="mt-0.5 max-w-[160px] truncate font-sans text-[11px] font-normal normal-case text-[#586B5F]">
                          {d.archivedReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onViewHistory(d)}
                          title={t.historyBtn}
                          className="border border-transparent p-2 text-[#111B15] hover:border-[#111B15] hover:bg-white"
                        >
                          <Clock className="h-4 w-4" />
                        </button>
                        {d.status === 'available' && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(d)}
                              title={t.edit}
                              className="border border-transparent p-2 text-[#111B15] hover:border-[#111B15] hover:bg-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestArchive(d)}
                              title={t.archive}
                              className="border border-transparent p-2 text-[#111B15] hover:border-rose-700 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Archive className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {d.status === 'archived' && (
                          <button
                            type="button"
                            onClick={() => onRequestRestore(d)}
                            title={t.restore}
                            className="shadow-brutal-sm inline-flex items-center gap-1 border-[1.5px] border-[#111B15] bg-white px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#111B15] hover:bg-[#05E562]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {t.restore}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Price Modal */}
      {editingDevice && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111B15]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="shadow-brutal-lg w-full max-w-md border-2 border-[#111B15] bg-white p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b-2 border-[#111B15] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold tracking-[0.02em] text-[#111B15] uppercase">
                  {t.editPriceTitle}
                </h3>
                <p className="mt-1 font-mono text-xs text-[#586B5F]">
                  {editingDevice.brand} {editingDevice.model} ·{' '}
                  <span className="font-bold text-[#00BA51]">{editingDevice.imei1}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDevice(null)}
                className="border-[1.5px] border-[#111B15] bg-white p-1.5 text-[#111B15] hover:bg-[#05E562]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.purchasePrice}
                </label>
                <input
                  type="number"
                  min="0"
                  value={editPurchase}
                  onChange={(e) => setEditPurchase(e.target.value)}
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.sellingPrice}
                </label>
                <input
                  type="number"
                  min="0"
                  value={editSelling}
                  onChange={(e) => setEditSelling(e.target.value)}
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                />
              </div>
              {editError && <p className="text-xs font-bold text-rose-700">{editError}</p>}
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingDevice(null)}
                className="shadow-brutal-sm min-h-[40px] border-[1.5px] border-[#111B15] bg-white px-4 text-sm font-bold text-[#111B15] hover:bg-[#F0FAF3]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="font-display shadow-brutal min-h-[40px] border-2 border-[#111B15] bg-[#05E562] px-5 text-sm font-bold tracking-[0.03em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white"
              >
                {t.updatePrice}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
