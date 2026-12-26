import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  FileText,
  History,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  ReceiptText,
  ScanBarcode,
  X,
  AlertCircle,
} from 'lucide-react';
import { AddStockModal, AddStockMode } from './components/AddStockModal';
import { BillingView } from './components/BillingView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { InvoicePreviewModal } from './components/InvoiceSheet';
import { InvoiceSettingsView } from './components/InvoiceSettingsView';
import { QuickScanView } from './components/QuickScanView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { StockHistoryModal } from './components/StockHistoryModal';
import { StockView } from './components/StockView';
import { TRANSLATIONS } from './i18n/translations';
import { dukaanStorage } from './services/storage';
import {
  BackupPayload,
  Bill,
  ConfirmOptions,
  DiscountType,
  DukaanStoreSnapshot,
  Language,
  PageId,
  PaymentMethod,
  PendingScanItem,
  PhoneDevice,
  ShopSettings,
  StockDefaults,
  StockHistoryEntry,
  ToastMessage,
} from './types/dukaan';
import { formatINR, isValidImei, makeId } from './utils/imei';

export default function App() {
  const [store, setStore] = useState<DukaanStoreSnapshot>(() => dukaanStorage.loadAll());
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // QuickScan shared defaults so shopkeepers can scan continuously
  const [scanDefaults, setScanDefaults] = useState<StockDefaults>({
    brand: '',
    model: '',
    ram: '8GB',
    storage: '128GB',
    colour: '',
    supplier: '',
    purchasePrice: 0,
    sellingPrice: 0,
  });

  // Modals & notifications
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalMode, setAddModalMode] = useState<AddStockMode>('single');
  const [addModalPrefill, setAddModalPrefill] = useState<Partial<PhoneDevice> | null>(null);
  const [historyDevice, setHistoryDevice] = useState<PhoneDevice | null>(null);
  const [previewBill, setPreviewBill] = useState<Bill | null>(null);
  const [confirmOptions, setConfirmOptions] = useState<ConfirmOptions | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const lang = store.settings.language;
  const t = TRANSLATIONS[lang];

  // Sync changes to localStorage
  useEffect(() => {
    dukaanStorage.saveAll(store);
  }, [store]);

  const showToast = (text: string, type: ToastMessage['type'] = 'success') => {
    const id = makeId();
    setToast({ id, text, type });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3600);
  };

  const existingInventoryImeis = useMemo(() => {
    const set = new Set<string>();
    store.devices.forEach((d) => {
      if (d.imei1) set.add(d.imei1);
      if (d.imei2) set.add(d.imei2);
    });
    return set;
  }, [store.devices]);

  const allBlockedImeis = useMemo(() => {
    const set = new Set<string>(existingInventoryImeis);
    store.pending.forEach((p) => {
      if (p.imei1) set.add(p.imei1);
      if (p.imei2) set.add(p.imei2);
    });
    return set;
  }, [existingInventoryImeis, store.pending]);

  const pushHistory = (
    list: StockHistoryEntry[],
    entry: Omit<StockHistoryEntry, 'id' | 'timestamp'>
  ): StockHistoryEntry[] => {
    return [
      { id: makeId(), timestamp: new Date().toISOString(), ...entry },
      ...list,
    ];
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLanguageChange = (nextLang: Language) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, language: nextLang },
    }));
  };

  const handleOpenAddSingle = (prefill?: Partial<PhoneDevice>) => {
    setAddModalMode('single');
    setAddModalPrefill(prefill || null);
    setAddModalOpen(true);
  };

  const handleOpenAddBulk = () => {
    setAddModalMode('bulk');
    setAddModalPrefill(null);
    setAddModalOpen(true);
  };

  const handleSaveSingleDevice = (payload: {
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
  }) => {
    const now = new Date().toISOString();
    const record: PhoneDevice = {
      id: makeId(),
      brand: payload.brand,
      model: payload.model,
      ram: payload.ram,
      storage: payload.storage,
      colour: payload.colour,
      supplier: payload.supplier,
      imei1: payload.imei1,
      imei2: payload.imei2,
      purchasePrice: payload.purchasePrice,
      sellingPrice: payload.sellingPrice,
      status: 'available',
      addedAt: now,
      updatedAt: now,
    };

    setStore((prev) => ({
      ...prev,
      devices: [record, ...prev.devices],
      pending: payload.consumePendingImei
        ? prev.pending.filter((p) => p.imei1 !== payload.consumePendingImei)
        : prev.pending,
      history: pushHistory(prev.history, {
        action: 'added',
        summary: `Added ${record.brand} ${record.model}`,
        deviceId: record.id,
        imei: record.imei1,
        details: `Purchase: ${formatINR(record.purchasePrice)} · Selling: ${formatINR(record.sellingPrice)}${
          record.supplier ? ` · Supplier: ${record.supplier}` : ''
        }`,
      }),
    }));
    showToast(t.stockSavedMsg, 'success');
  };

  const handleStageBulk = (items: PendingScanItem[]) => {
    setStore((prev) => ({
      ...prev,
      pending: [...items, ...prev.pending],
    }));
    setActivePage('quickscan');
    showToast(`${items.length} ${t.bulkStagedMsg}`, 'info');
  };

  const handleAddPending = (item: PendingScanItem) => {
    setStore((prev) => ({
      ...prev,
      pending: [item, ...prev.pending],
    }));
  };

  const handleRemovePending = (id: string) => {
    setStore((prev) => ({
      ...prev,
      pending: prev.pending.filter((p) => p.id !== id),
    }));
  };

  const handleRequestClearPending = () => {
    setConfirmOptions({
      title: t.clearBatch,
      description: `Remove all ${store.pending.length} scanned phone(s) from the pending batch? Saved stock will not be affected.`,
      confirmLabel: t.clearBatch,
      variant: 'danger',
      onConfirm: () => {
        setStore((prev) => ({ ...prev, pending: [] }));
        showToast('Pending batch cleared.', 'info');
      },
    });
  };

  const handleCommitPendingBatch = () => {
    const now = new Date().toISOString();
    setStore((prev) => {
      const taken = new Set<string>();
      prev.devices.forEach((d) => {
        taken.add(d.imei1);
        if (d.imei2) taken.add(d.imei2);
      });

      const created: PhoneDevice[] = [];
      const keptPending: PendingScanItem[] = [];

      for (const item of prev.pending) {
        const im1Ok = isValidImei(item.imei1) && !taken.has(item.imei1);
        const im2Ok = !item.imei2 || (isValidImei(item.imei2) && !taken.has(item.imei2));
        if (im1Ok && im2Ok && item.brand.trim() && item.model.trim()) {
          taken.add(item.imei1);
          if (item.imei2) taken.add(item.imei2);
          created.push({
            id: makeId(),
            brand: item.brand.trim(),
            model: item.model.trim(),
            ram: item.ram,
            storage: item.storage,
            colour: item.colour,
            supplier: item.supplier,
            imei1: item.imei1,
            imei2: item.imei2,
            purchasePrice: item.purchasePrice,
            sellingPrice: item.sellingPrice,
            status: 'available',
            addedAt: now,
            updatedAt: now,
          });
        } else {
          keptPending.push(item);
        }
      }

      if (created.length === 0) return prev;

      const summary =
        created.length === 1
          ? `Added ${created[0].brand} ${created[0].model}`
          : `Bulk added ${created.length} phone(s) from QuickScan batch`;

      const nextHistory = pushHistory(prev.history, {
        action: created.length === 1 ? 'added' : 'bulk_added',
        summary,
        deviceId: created.length === 1 ? created[0].id : undefined,
        imei: created.length === 1 ? created[0].imei1 : undefined,
        details: `Purchase value: ${formatINR(
          created.reduce((s, d) => s + d.purchasePrice, 0)
        )}`,
      });

      return {
        ...prev,
        devices: [...created, ...prev.devices],
        pending: keptPending,
        history: nextHistory,
      };
    });
    showToast(t.stockSavedMsg, 'success');
  };

  const handleOpenFirstPendingInForm = () => {
    const first = store.pending[0];
    if (!first) return;
    handleOpenAddSingle({
      brand: first.brand,
      model: first.model,
      ram: first.ram,
      storage: first.storage,
      colour: first.colour,
      supplier: first.supplier,
      purchasePrice: first.purchasePrice,
      sellingPrice: first.sellingPrice,
      imei1: first.imei1,
      imei2: first.imei2,
    });
  };

  const handleUpdatePrice = (deviceId: string, purchasePrice: number, sellingPrice: number) => {
    setStore((prev) => {
      const target = prev.devices.find((d) => d.id === deviceId);
      if (!target) return prev;
      const now = new Date().toISOString();
      return {
        ...prev,
        devices: prev.devices.map((d) =>
          d.id === deviceId ? { ...d, purchasePrice, sellingPrice, updatedAt: now } : d
        ),
        history: pushHistory(prev.history, {
          action: 'price_updated',
          summary: `Updated price for ${target.brand} ${target.model}`,
          deviceId: target.id,
          imei: target.imei1,
          details: `Purchase: ${formatINR(target.purchasePrice)} → ${formatINR(
            purchasePrice
          )} · Selling: ${formatINR(target.sellingPrice)} → ${formatINR(sellingPrice)}`,
        }),
      };
    });
    showToast('Device price updated.', 'success');
  };

  const handleRequestArchive = (device: PhoneDevice) => {
    setConfirmOptions({
      title: t.archiveConfirmTitle,
      description: `${device.brand} ${device.model} (IMEI: ${device.imei1}). ${t.archiveConfirmDesc}`,
      confirmLabel: t.archive,
      variant: 'danger',
      requireReason: true,
      reasonPlaceholder: t.archiveReasonPlaceholder,
      onConfirm: (reason) => {
        const now = new Date().toISOString();
        setStore((prev) => ({
          ...prev,
          devices: prev.devices.map((d) =>
            d.id === device.id
              ? {
                  ...d,
                  status: 'archived',
                  archivedAt: now,
                  archivedReason: reason || 'Archived by shop owner',
                  updatedAt: now,
                }
              : d
          ),
          history: pushHistory(prev.history, {
            action: 'archived',
            summary: `Archived ${device.brand} ${device.model}`,
            deviceId: device.id,
            imei: device.imei1,
            details: `Reason: ${reason || 'Archived by shop owner'}`,
          }),
        }));
        showToast('Record archived safely.', 'info');
      },
    });
  };

  const handleRequestRestore = (device: PhoneDevice) => {
    setConfirmOptions({
      title: t.restoreConfirmTitle,
      description: `${device.brand} ${device.model} (IMEI: ${device.imei1}). ${t.restoreConfirmDesc}`,
      confirmLabel: t.restore,
      onConfirm: () => {
        const now = new Date().toISOString();
        setStore((prev) => ({
          ...prev,
          devices: prev.devices.map((d) =>
            d.id === device.id
              ? {
                  ...d,
                  status: 'available',
                  archivedAt: undefined,
                  archivedReason: undefined,
                  updatedAt: now,
                }
              : d
          ),
          history: pushHistory(prev.history, {
            action: 'restored',
            summary: `Restored ${device.brand} ${device.model} to Available`,
            deviceId: device.id,
            imei: device.imei1,
          }),
        }));
        showToast('Device restored to Available stock.', 'success');
      },
    });
  };

  const handleCreateBill = (payload: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    customerGstin: string;
    items: Array<{ deviceId: string; unitPrice: number }>;
    discountType: DiscountType;
    discountValue: number;
    gstRate: number;
    gstInclusive: boolean;
    paymentMethod: PaymentMethod;
    notes: string;
  }): Bill | null => {
    const devMap = new Map(store.devices.map((d) => [d.id, d]));
    const billItems = payload.items
      .map((line) => {
        const d = devMap.get(line.deviceId);
        if (!d || d.status !== 'available') return null;
        return {
          deviceId: d.id,
          brand: d.brand,
          model: d.model,
          ram: d.ram,
          storage: d.storage,
          colour: d.colour,
          imei1: d.imei1,
          imei2: d.imei2,
          unitPrice: line.unitPrice,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (billItems.length === 0) {
      showToast('Selected devices are no longer available.', 'error');
      return null;
    }

    const subtotal = billItems.reduce((s, it) => s + it.unitPrice, 0);
    const discountAmount = Math.min(
      subtotal,
      payload.discountType === 'percent'
        ? +(subtotal * (payload.discountValue / 100)).toFixed(2)
        : payload.discountValue
    );
    const afterDiscount = Math.max(0, subtotal - discountAmount);

    let taxableAmount = afterDiscount;
    let totalGst = 0;
    let grandTotal = afterDiscount;

    if (payload.gstRate > 0) {
      if (payload.gstInclusive) {
        taxableAmount = +(afterDiscount / (1 + payload.gstRate / 100)).toFixed(2);
        totalGst = +(afterDiscount - taxableAmount).toFixed(2);
        grandTotal = +afterDiscount.toFixed(2);
      } else {
        taxableAmount = +afterDiscount.toFixed(2);
        totalGst = +(taxableAmount * (payload.gstRate / 100)).toFixed(2);
        grandTotal = +(taxableAmount + totalGst).toFixed(2);
      }
    }
    const cgstAmount = +(totalGst / 2).toFixed(2);
    const sgstAmount = +(totalGst - cgstAmount).toFixed(2);

    const now = new Date().toISOString();
    const seq = store.settings.nextInvoiceSeq || 1001;
    const prefix = store.settings.invoicePrefix || 'DOS';
    const invoiceNumber = `${prefix}-${seq}`;

    const bill: Bill = {
      id: makeId(),
      invoiceNumber,
      createdAt: now,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerAddress: payload.customerAddress,
      customerGstin: payload.customerGstin,
      items: billItems,
      subtotal,
      discountType: payload.discountType,
      discountValue: payload.discountValue,
      discountAmount,
      taxableAmount,
      gstRate: payload.gstRate,
      gstInclusive: payload.gstInclusive,
      cgstAmount,
      sgstAmount,
      totalGst,
      grandTotal,
      paymentMethod: payload.paymentMethod,
      notes: payload.notes,
    };

    const soldIds = new Set(billItems.map((i) => i.deviceId));

    setStore((prev) => {
      let nextHistory = pushHistory(prev.history, {
        action: 'bill_created',
        summary: `Generated invoice ${invoiceNumber} for ${bill.customerName}`,
        billId: bill.id,
        invoiceNumber,
        details: `${billItems.length} item(s) · ${bill.paymentMethod.toUpperCase()} · ${formatINR(
          grandTotal,
          true
        )}`,
      });
      for (const it of billItems) {
        nextHistory = pushHistory(nextHistory, {
          action: 'sold',
          summary: `Sold ${it.brand} ${it.model} to ${bill.customerName}`,
          deviceId: it.deviceId,
          imei: it.imei1,
          billId: bill.id,
          invoiceNumber,
          details: `Sold for ${formatINR(it.unitPrice)}`,
        });
      }

      return {
        ...prev,
        devices: prev.devices.map((d) =>
          soldIds.has(d.id)
            ? {
                ...d,
                status: 'sold',
                sellingPrice:
                  billItems.find((i) => i.deviceId === d.id)?.unitPrice ?? d.sellingPrice,
                soldAt: now,
                billId: bill.id,
                updatedAt: now,
              }
            : d
        ),
        bills: [bill, ...prev.bills],
        history: nextHistory,
        settings: { ...prev.settings, nextInvoiceSeq: seq + 1 },
      };
    });

    showToast(`Invoice ${invoiceNumber} generated!`, 'success');
    return bill;
  };

  const handleSaveSettings = (next: ShopSettings, msg: string) => {
    setStore((prev) => ({
      ...prev,
      settings: next,
      history: pushHistory(prev.history, {
        action: 'settings_updated',
        summary: msg,
      }),
    }));
    showToast(msg, 'success');
  };

  const handleRequestRestoreBackup = (payload: BackupPayload) => {
    setConfirmOptions({
      title: t.restoreBackup,
      description: `Replace current local workspace with backup from ${payload.exportedAt.slice(
        0,
        10
      )} (${payload.devices.length} devices, ${payload.bills.length} bills)?`,
      confirmLabel: t.restore,
      variant: 'danger',
      onConfirm: () => {
        setStore({
          devices: payload.devices,
          pending: payload.pending,
          bills: payload.bills,
          history: pushHistory(payload.history, {
            action: 'backup_restored',
            summary: `Restored backup (${payload.devices.length} devices, ${payload.bills.length} bills)`,
          }),
          settings: payload.settings,
        });
        showToast('Backup restored successfully.', 'success');
      },
    });
  };

  const handleRequestResetDemo = () => {
    setConfirmOptions({
      title: t.resetDemoData,
      description:
        'This will delete and reset all local stock, pending scans, bills, history, and shop settings to an empty workspace. Download a JSON backup first if you want to keep your records.',
      confirmLabel: t.resetDemoData,
      variant: 'danger',
      onConfirm: () => {
        const fresh = dukaanStorage.resetAllData();
        setStore(fresh);
        setScanDefaults({
          brand: '',
          model: '',
          ram: '8GB',
          storage: '128GB',
          colour: '',
          supplier: '',
          purchasePrice: 0,
          sellingPrice: 0,
        });
        showToast('All data deleted and reset.', 'info');
      },
    });
  };

  const pageTitles: Record<PageId, string> = {
    dashboard: t.navDashboard,
    stock: t.navStock,
    quickscan: t.navQuickScan,
    billing: t.navBilling,
    reports: t.navReports,
    invoice: t.navInvoice,
    settings: t.navSettings,
  };

  const navGroups: Array<{
    label: string;
    items: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard; count?: number }>;
  }> = [
    {
      label: t.navMainMenu,
      items: [
        { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
        { id: 'stock', label: t.navStock, icon: Package },
        {
          id: 'quickscan',
          label: t.navQuickScan,
          icon: ScanBarcode,
          count: store.pending.length > 0 ? store.pending.length : undefined,
        },
        { id: 'billing', label: t.navBilling, icon: ReceiptText },
        { id: 'invoice', label: t.navInvoice, icon: FileText },
      ],
    },
    {
      label: t.navBusiness,
      items: [
        { id: 'reports', label: t.navReports, icon: BarChart3 },
        { id: 'settings', label: t.navSettings, icon: History },
      ],
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between border-r-2 border-[#111B15] bg-[#EBF1EC] px-4 py-3.5 text-[#111B15]">
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pr-1.5 pb-1.5">
        {/* Brand Box */}
        <div className="flex items-start justify-between gap-2">
          <div className="shadow-brutal-md flex-1 border-2 border-[#111B15] bg-white px-3.5 py-2.5">
            <div className="font-display text-[1.55rem] leading-none font-bold tracking-[0.04em] text-[#111B15] uppercase">
              Dukaan
              <span className="ml-0.5 bg-[#05E562] px-1 text-[#111B15]">OS</span>
            </div>
            <p className="mt-1 font-mono text-[9.5px] leading-snug font-bold tracking-[0.06em] text-[#586B5F] uppercase">
              {t.tagline}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="border-2 border-[#111B15] bg-white p-1.5 text-[#111B15] hover:bg-[#05E562] lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-3">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-1 font-mono text-[9.5px] font-bold tracking-[0.12em] text-[#586B5F] uppercase">
                {group.label}
              </p>
              <div className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex min-h-[34px] w-full items-center justify-between gap-2 border-[1.5px] border-[#111B15] px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                        active
                          ? 'shadow-brutal bg-[#05E562] font-bold text-[#000000]'
                          : 'shadow-brutal-sm bg-white font-semibold text-[#111B15] hover:bg-[#F0FAF3]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span className="border border-[#111B15] bg-[#111B15] px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold tabular-nums text-white">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Language Switcher & Local Mode Footer */}
      <div className="mt-2.5 flex shrink-0 flex-col gap-2 border-t-2 border-[#111B15] pt-2.5 pr-1">
        <div className="shadow-brutal-sm flex border-[1.5px] border-[#111B15] bg-white p-[2px]">
          {([
            ['hinglish', 'Hing'],
            ['hi', 'हिं'],
            ['en', 'EN'],
          ] as const).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => handleLanguageChange(code)}
              className={`min-h-[26px] flex-1 font-mono text-[11px] whitespace-nowrap transition-colors ${
                lang === code
                  ? 'bg-[#05E562] font-bold text-[#111B15]'
                  : 'bg-transparent font-bold text-[#586B5F] hover:text-[#111B15]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div>
          <p className="truncate text-[13px] leading-tight font-bold text-[#111B15]">
            {store.settings.ownerName}
          </p>
          <p className="font-mono text-[9px] font-bold tracking-[0.03em] text-[#586B5F] uppercase">
            {t.localModeLabel} · Yash Rajvanshi
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F7F4] text-[#111B15]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[252px]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#111B15]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[84vw]">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#F4F7F4] lg:pl-[252px]">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-[64px] items-center justify-between gap-4 border-b-2 border-[#111B15] bg-white px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="shadow-brutal-sm inline-flex h-9 w-9 shrink-0 items-center justify-center border-[1.5px] border-[#111B15] bg-white text-[#111B15] hover:bg-[#05E562] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display truncate text-2xl font-bold tracking-[0.05em] text-[#111B15] uppercase sm:text-[1.85rem]">
              {pageTitles[activePage]}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('billing')}
            className="font-display shadow-brutal inline-flex min-h-[38px] shrink-0 items-center gap-1.5 border-2 border-[#111B15] bg-[#05E562] px-4 py-1.5 text-[0.9rem] font-bold tracking-[0.03em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white whitespace-nowrap"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            {t.newBillCta}
          </button>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 sm:px-7 sm:py-4">
          <div className="mx-auto max-w-[1440px]">
            {activePage === 'dashboard' && (
              <DashboardView
                devices={store.devices}
                bills={store.bills}
                lowStockThreshold={store.settings.lowStockThreshold}
                shopName={store.settings.shopName}
                t={t}
                onNavigate={handleNavigate}
                onOpenAddSingle={handleOpenAddSingle}
                onOpenAddBulk={handleOpenAddBulk}
                onViewInvoice={setPreviewBill}
              />
            )}

            {activePage === 'stock' && (
              <StockView
                devices={store.devices}
                t={t}
                onOpenAddSingle={() => handleOpenAddSingle()}
                onOpenAddBulk={handleOpenAddBulk}
                onOpenQuickScan={() => handleNavigate('quickscan')}
                onViewHistory={setHistoryDevice}
                onRequestArchive={handleRequestArchive}
                onRequestRestore={handleRequestRestore}
                onUpdatePrice={handleUpdatePrice}
              />
            )}

            {activePage === 'quickscan' && (
              <QuickScanView
                pending={store.pending}
                defaults={scanDefaults}
                existingInventoryImeis={existingInventoryImeis}
                t={t}
                onDefaultsChange={setScanDefaults}
                onAddPending={handleAddPending}
                onRemovePending={handleRemovePending}
                onRequestClearPending={handleRequestClearPending}
                onCommitBatch={handleCommitPendingBatch}
                onOpenFirstInSingleForm={handleOpenFirstPendingInForm}
              />
            )}

            {activePage === 'billing' && (
              <BillingView
                devices={store.devices}
                bills={store.bills}
                defaultGstRate={store.settings.defaultGstRate}
                t={t}
                onCreateBill={handleCreateBill}
                onViewInvoice={setPreviewBill}
                onOpenInvoiceSettings={() => handleNavigate('invoice')}
              />
            )}

            {activePage === 'reports' && (
              <ReportsView devices={store.devices} bills={store.bills} t={t} />
            )}

            {activePage === 'invoice' && (
              <InvoiceSettingsView
                settings={store.settings}
                sampleBill={store.bills[0] || null}
                t={t}
                onSaveSettings={handleSaveSettings}
              />
            )}

            {activePage === 'settings' && (
              <SettingsView
                snapshot={store}
                t={t}
                onSaveSettings={handleSaveSettings}
                onRequestRestoreBackup={handleRequestRestoreBackup}
                onRequestResetDemo={handleRequestResetDemo}
              />
            )}
          </div>
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`no-print shadow-brutal-md fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2.5 border-2 border-[#111B15] px-4 py-3 text-sm font-bold ${
            toast.type === 'success'
              ? 'bg-[#05E562] text-[#111B15]'
              : toast.type === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-white text-[#111B15]'
          }`}
          role="status"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Global Modals */}
      <AddStockModal
        open={addModalOpen}
        initialMode={addModalMode}
        prefill={addModalPrefill}
        pending={store.pending}
        existingImeis={allBlockedImeis}
        t={t}
        onClose={() => setAddModalOpen(false)}
        onSaveSingle={handleSaveSingleDevice}
        onStageBulk={handleStageBulk}
      />

      <StockHistoryModal
        device={historyDevice}
        history={store.history}
        title={t.deviceHistoryTitle}
        closeLabel={t.close}
        emptyLabel={t.auditEmpty}
        onClose={() => setHistoryDevice(null)}
      />

      <InvoicePreviewModal
        bill={previewBill}
        settings={store.settings}
        onClose={() => setPreviewBill(null)}
        printLabel={t.print}
        closeLabel={t.close}
      />

      <ConfirmDialog
        options={confirmOptions}
        defaultCancelLabel={t.cancel}
        onClose={() => setConfirmOptions(null)}
      />
    </div>
  );
}
