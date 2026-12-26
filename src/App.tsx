import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  CheckCircle2,
  Cloud,
  FileText,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  Plus,
  ReceiptText,
  ScanBarcode,
  Upload,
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
import { auth, signInWithGoogle, signOutAccount } from './firebase';
import { TRANSLATIONS } from './i18n/translations';
import {
  cloudAddPendingItems,
  cloudArchiveDevice,
  cloudClearPending,
  cloudCommitPendingBatch,
  cloudCreateBill,
  cloudRemovePendingItem,
  cloudReplaceFromSnapshot,
  cloudResetAllData,
  cloudRestoreDevice,
  cloudSaveSettings,
  cloudSaveSingleDevice,
  cloudUpdateDevicePrice,
  cloudUpdateLanguage,
  ensureShopProfile,
  subscribeToShopData,
} from './services/cloudSync';
import { DEFAULT_SETTINGS, dukaanStorage } from './services/storage';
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

  // Firebase Auth & cross-device cloud sync state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [offerLocalImport, setOfferLocalImport] = useState(false);
  const [importDismissed, setImportDismissed] = useState(false);
  const localSnapshotRef = useRef<DukaanStoreSnapshot | null>(null);
  const hadUserRef = useRef(false);

  const lang = store.settings.language;
  const t = TRANSLATIONS[lang];

  const hasMeaningfulData = (snap: DukaanStoreSnapshot | null): boolean => {
    if (!snap) return false;
    return (
      snap.devices.length > 0 ||
      snap.bills.length > 0 ||
      snap.pending.length > 0 ||
      snap.settings.shopName.trim().length > 0
    );
  };

  // Subscribe to Firebase Auth state once on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user && hadUserRef.current) {
        hadUserRef.current = false;
        setCloudReady(false);
        setOfferLocalImport(false);
        setImportDismissed(false);
        setStore(dukaanStorage.loadAll());
      } else if (user) {
        hadUserRef.current = true;
      }
    });
    return unsubscribe;
  }, []);

  // Connect live Firestore listeners when signed in
  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;
    let unsubscribeData: (() => void) | null = null;

    const localSnap = dukaanStorage.loadAll();
    localSnapshotRef.current = localSnap;
    const localHasData = hasMeaningfulData(localSnap);
    setCloudReady(false);
    setOfferLocalImport(false);
    setImportDismissed(false);

    const initialSettings: ShopSettings = {
      ...DEFAULT_SETTINGS,
      ...localSnap.settings,
      ownerName: localSnap.settings.ownerName || authUser.displayName || 'Shop Owner',
    };

    ensureShopProfile(authUser.uid, initialSettings)
      .then(({ settings }) => {
        if (cancelled) return;
        setStore((prev) => ({ ...prev, settings }));
        unsubscribeData = subscribeToShopData(authUser.uid, {
          onSettings: (nextSettings) => {
            setStore((prev) => ({ ...prev, settings: nextSettings }));
          },
          onDevices: (devices) => {
            setStore((prev) => ({ ...prev, devices }));
          },
          onPending: (pending) => {
            setStore((prev) => ({ ...prev, pending }));
          },
          onBills: (bills) => {
            setStore((prev) => ({ ...prev, bills }));
          },
          onHistory: (history) => {
            setStore((prev) => ({ ...prev, history }));
          },
          onInitialLoadComplete: (hasExistingData) => {
            setCloudReady(true);
            if (!hasExistingData && localHasData) {
              setOfferLocalImport(true);
            }
          },
        });
      })
      .catch((error) => {
        console.error('Failed to initialize cloud shop profile:', error);
        if (!cancelled) {
          showToast('Cloud sync failed to connect. Check internet connection.', 'error');
        }
      });

    return () => {
      cancelled = true;
      if (unsubscribeData) unsubscribeData();
    };
  }, [authUser]);

  // Persist to localStorage only while signed out (so local data stays untouched as fallback)
  useEffect(() => {
    if (!authReady || authUser) return;
    dukaanStorage.saveAll(store);
  }, [store, authReady, authUser]);

  const reportCloudError = (err: unknown, fallbackMessage: string) => {
    console.error(fallbackMessage, err);
    showToast(fallbackMessage, 'error');
  };

  const makeHistoryEntry = (
    entry: Omit<StockHistoryEntry, 'id' | 'timestamp'>
  ): StockHistoryEntry => ({
    id: makeId(),
    timestamp: new Date().toISOString(),
    ...entry,
  });

  const handleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast('Signed in! Cloud sync is now active.', 'success');
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      console.error('Google Sign-In error:', error);
      showToast('Could not sign in with Google. Please try again.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await signOutAccount();
      showToast('Signed out. Switched back to local mode.', 'info');
    } catch (error) {
      console.error('Sign-Out error:', error);
      showToast('Could not sign out. Please try again.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRequestUploadLocal = () => {
    const local = localSnapshotRef.current;
    if (!authUser || !local || !hasMeaningfulData(local)) return;
    setConfirmOptions({
      title: 'Upload Local Data to Cloud?',
      description: `Copy ${local.devices.length} device(s), ${local.bills.length} bill(s), and ${local.pending.length} pending scan(s) from this browser into ${authUser.email || 'your account'} so they sync across laptop and mobile?`,
      confirmLabel: 'Upload & Sync',
      onConfirm: () => {
        setAuthBusy(true);
        const audit = makeHistoryEntry({
          action: 'backup_restored',
          summary: `Uploaded local workspace (${local.devices.length} devices, ${local.bills.length} bills)`,
        });
        cloudReplaceFromSnapshot(authUser.uid, local, audit)
          .then(() => {
            setOfferLocalImport(false);
            showToast('Local data uploaded and synced to your account!', 'success');
          })
          .catch((err) => reportCloudError(err, 'Failed to upload local data to cloud.'))
          .finally(() => setAuthBusy(false));
      },
    });
  };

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
    if (authUser) {
      cloudUpdateLanguage(authUser.uid, nextLang).catch((err) =>
        reportCloudError(err, 'Failed to sync language preference.')
      );
    }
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

    const historyEntry = makeHistoryEntry({
      action: 'added',
      summary: `Added ${record.brand} ${record.model}`,
      deviceId: record.id,
      imei: record.imei1,
      details: `Purchase: ${formatINR(record.purchasePrice)} · Selling: ${formatINR(record.sellingPrice)}${
        record.supplier ? ` · Supplier: ${record.supplier}` : ''
      }`,
    });

    if (authUser) {
      const consumePendingId = payload.consumePendingImei
        ? store.pending.find((p) => p.imei1 === payload.consumePendingImei)?.id
        : undefined;
      cloudSaveSingleDevice(authUser.uid, record, historyEntry, consumePendingId)
        .then(() => showToast(t.stockSavedMsg, 'success'))
        .catch((err) => reportCloudError(err, 'Failed to save stock to cloud.'));
      return;
    }

    setStore((prev) => ({
      ...prev,
      devices: [record, ...prev.devices],
      pending: payload.consumePendingImei
        ? prev.pending.filter((p) => p.imei1 !== payload.consumePendingImei)
        : prev.pending,
      history: [historyEntry, ...prev.history],
    }));
    showToast(t.stockSavedMsg, 'success');
  };

  const handleStageBulk = (items: PendingScanItem[]) => {
    if (authUser) {
      cloudAddPendingItems(authUser.uid, items)
        .then(() => showToast(`${items.length} ${t.bulkStagedMsg}`, 'info'))
        .catch((err) => reportCloudError(err, 'Failed to sync staged items.'));
      setActivePage('quickscan');
      return;
    }
    setStore((prev) => ({
      ...prev,
      pending: [...items, ...prev.pending],
    }));
    setActivePage('quickscan');
    showToast(`${items.length} ${t.bulkStagedMsg}`, 'info');
  };

  const handleAddPending = (item: PendingScanItem) => {
    if (authUser) {
      cloudAddPendingItems(authUser.uid, [item]).catch((err) =>
        reportCloudError(err, 'Failed to sync scanned item.')
      );
      return;
    }
    setStore((prev) => ({
      ...prev,
      pending: [item, ...prev.pending],
    }));
  };

  const handleRemovePending = (id: string) => {
    if (authUser) {
      cloudRemovePendingItem(authUser.uid, id).catch((err) =>
        reportCloudError(err, 'Failed to remove scanned item.')
      );
      return;
    }
    setStore((prev) => ({
      ...prev,
      pending: prev.pending.filter((p) => p.id !== id),
    }));
  };

  const handleRequestClearPending = () => {
    const pendingIds = store.pending.map((p) => p.id);
    setConfirmOptions({
      title: t.clearBatch,
      description: `Remove all ${store.pending.length} scanned phone(s) from the pending batch? Saved stock will not be affected.`,
      confirmLabel: t.clearBatch,
      variant: 'danger',
      onConfirm: () => {
        if (authUser) {
          cloudClearPending(authUser.uid, pendingIds)
            .then(() => showToast('Pending batch cleared.', 'info'))
            .catch((err) => reportCloudError(err, 'Failed to clear pending batch.'));
          return;
        }
        setStore((prev) => ({ ...prev, pending: [] }));
        showToast('Pending batch cleared.', 'info');
      },
    });
  };

  const handleCommitPendingBatch = () => {
    const now = new Date().toISOString();
    const taken = new Set<string>();
    store.devices.forEach((d) => {
      taken.add(d.imei1);
      if (d.imei2) taken.add(d.imei2);
    });

    const created: PhoneDevice[] = [];
    const consumedIds: string[] = [];
    const keptPending: PendingScanItem[] = [];

    for (const item of store.pending) {
      const im1Ok = isValidImei(item.imei1) && !taken.has(item.imei1);
      const im2Ok = !item.imei2 || (isValidImei(item.imei2) && !taken.has(item.imei2));
      if (im1Ok && im2Ok && item.brand.trim() && item.model.trim()) {
        taken.add(item.imei1);
        if (item.imei2) taken.add(item.imei2);
        consumedIds.push(item.id);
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

    if (created.length === 0) return;

    const summary =
      created.length === 1
        ? `Added ${created[0].brand} ${created[0].model}`
        : `Bulk added ${created.length} phone(s) from QuickScan batch`;

    const historyEntry = makeHistoryEntry({
      action: created.length === 1 ? 'added' : 'bulk_added',
      summary,
      deviceId: created.length === 1 ? created[0].id : undefined,
      imei: created.length === 1 ? created[0].imei1 : undefined,
      details: `Purchase value: ${formatINR(
        created.reduce((s, d) => s + d.purchasePrice, 0)
      )}`,
    });

    if (authUser) {
      cloudCommitPendingBatch(authUser.uid, created, consumedIds, historyEntry)
        .then(() => showToast(t.stockSavedMsg, 'success'))
        .catch((err) => reportCloudError(err, 'Failed to save batch to cloud.'));
      return;
    }

    setStore((prev) => ({
      ...prev,
      devices: [...created, ...prev.devices],
      pending: keptPending,
      history: [historyEntry, ...prev.history],
    }));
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
    const target = store.devices.find((d) => d.id === deviceId);
    if (!target) return;
    const historyEntry = makeHistoryEntry({
      action: 'price_updated',
      summary: `Updated price for ${target.brand} ${target.model}`,
      deviceId: target.id,
      imei: target.imei1,
      details: `Purchase: ${formatINR(target.purchasePrice)} → ${formatINR(
        purchasePrice
      )} · Selling: ${formatINR(target.sellingPrice)} → ${formatINR(sellingPrice)}`,
    });

    if (authUser) {
      cloudUpdateDevicePrice(authUser.uid, deviceId, purchasePrice, sellingPrice, historyEntry)
        .then(() => showToast('Device price updated.', 'success'))
        .catch((err) => reportCloudError(err, 'Failed to update price in cloud.'));
      return;
    }

    const now = new Date().toISOString();
    setStore((prev) => ({
      ...prev,
      devices: prev.devices.map((d) =>
        d.id === deviceId ? { ...d, purchasePrice, sellingPrice, updatedAt: now } : d
      ),
      history: [historyEntry, ...prev.history],
    }));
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
        const archivedReason = reason || 'Archived by shop owner';
        const historyEntry = makeHistoryEntry({
          action: 'archived',
          summary: `Archived ${device.brand} ${device.model}`,
          deviceId: device.id,
          imei: device.imei1,
          details: `Reason: ${archivedReason}`,
        });

        if (authUser) {
          cloudArchiveDevice(authUser.uid, device.id, now, archivedReason, historyEntry)
            .then(() => showToast('Record archived safely.', 'info'))
            .catch((err) => reportCloudError(err, 'Failed to archive record in cloud.'));
          return;
        }

        setStore((prev) => ({
          ...prev,
          devices: prev.devices.map((d) =>
            d.id === device.id
              ? {
                  ...d,
                  status: 'archived',
                  archivedAt: now,
                  archivedReason,
                  updatedAt: now,
                }
              : d
          ),
          history: [historyEntry, ...prev.history],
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
        const historyEntry = makeHistoryEntry({
          action: 'restored',
          summary: `Restored ${device.brand} ${device.model} to Available`,
          deviceId: device.id,
          imei: device.imei1,
        });

        if (authUser) {
          cloudRestoreDevice(authUser.uid, device.id, historyEntry)
            .then(() => showToast('Device restored to Available stock.', 'success'))
            .catch((err) => reportCloudError(err, 'Failed to restore record in cloud.'));
          return;
        }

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
          history: [historyEntry, ...prev.history],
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

    const historyEntries: StockHistoryEntry[] = [
      makeHistoryEntry({
        action: 'bill_created',
        summary: `Generated invoice ${invoiceNumber} for ${bill.customerName}`,
        billId: bill.id,
        invoiceNumber,
        details: `${billItems.length} item(s) · ${bill.paymentMethod.toUpperCase()} · ${formatINR(
          grandTotal,
          true
        )}`,
      }),
      ...billItems.map((it) =>
        makeHistoryEntry({
          action: 'sold',
          summary: `Sold ${it.brand} ${it.model} to ${bill.customerName}`,
          deviceId: it.deviceId,
          imei: it.imei1,
          billId: bill.id,
          invoiceNumber,
          details: `Sold for ${formatINR(it.unitPrice)}`,
        })
      ),
    ];

    if (authUser) {
      cloudCreateBill(
        authUser.uid,
        bill,
        billItems.map((it) => ({
          deviceId: it.deviceId,
          unitPrice: it.unitPrice,
          soldAt: now,
        })),
        historyEntries,
        seq + 1
      ).catch((err) => reportCloudError(err, `Failed to sync invoice ${invoiceNumber} to cloud.`));
      showToast(`Invoice ${invoiceNumber} generated!`, 'success');
      return bill;
    }

    setStore((prev) => ({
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
      history: [...historyEntries.reverse(), ...prev.history],
      settings: { ...prev.settings, nextInvoiceSeq: seq + 1 },
    }));

    showToast(`Invoice ${invoiceNumber} generated!`, 'success');
    return bill;
  };

  const handleSaveSettings = (next: ShopSettings, msg: string) => {
    const historyEntry = makeHistoryEntry({
      action: 'settings_updated',
      summary: msg,
    });
    if (authUser) {
      cloudSaveSettings(authUser.uid, next, historyEntry)
        .then(() => showToast(msg, 'success'))
        .catch((err) => reportCloudError(err, 'Failed to sync settings to cloud.'));
      return;
    }
    setStore((prev) => ({
      ...prev,
      settings: next,
      history: [historyEntry, ...prev.history],
    }));
    showToast(msg, 'success');
  };

  const handleRequestRestoreBackup = (payload: BackupPayload) => {
    setConfirmOptions({
      title: t.restoreBackup,
      description: `Replace current ${authUser ? 'cloud account' : 'local workspace'} with backup from ${payload.exportedAt.slice(
        0,
        10
      )} (${payload.devices.length} devices, ${payload.bills.length} bills)?`,
      confirmLabel: t.restore,
      variant: 'danger',
      onConfirm: () => {
        const audit = makeHistoryEntry({
          action: 'backup_restored',
          summary: `Restored backup (${payload.devices.length} devices, ${payload.bills.length} bills)`,
        });
        if (authUser) {
          cloudReplaceFromSnapshot(authUser.uid, payload, audit)
            .then(() => showToast('Backup restored and synced to cloud.', 'success'))
            .catch((err) => reportCloudError(err, 'Failed to restore backup to cloud.'));
          return;
        }
        setStore({
          devices: payload.devices,
          pending: payload.pending,
          bills: payload.bills,
          history: [audit, ...payload.history],
          settings: payload.settings,
        });
        showToast('Backup restored successfully.', 'success');
      },
    });
  };

  const handleRequestResetDemo = () => {
    setConfirmOptions({
      title: t.resetDemoData,
      description: `This will delete and reset all ${authUser ? 'cloud account' : 'local'} stock, pending scans, bills, history, and shop settings to an empty workspace. Download a JSON backup first if you want to keep your records.`,
      confirmLabel: t.resetDemoData,
      variant: 'danger',
      onConfirm: () => {
        const emptyDefaults: StockDefaults = {
          brand: '',
          model: '',
          ram: '8GB',
          storage: '128GB',
          colour: '',
          supplier: '',
          purchasePrice: 0,
          sellingPrice: 0,
        };
        if (authUser) {
          cloudResetAllData(authUser.uid)
            .then(() => {
              setScanDefaults(emptyDefaults);
              showToast('All cloud account data deleted and reset.', 'info');
            })
            .catch((err) => reportCloudError(err, 'Failed to reset cloud data.'));
          return;
        }
        const fresh = dukaanStorage.resetAllData();
        setStore(fresh);
        setScanDefaults(emptyDefaults);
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

      {/* Account Sync, Language Switcher & Footer */}
      <div className="mt-2.5 flex shrink-0 flex-col gap-2 border-t-2 border-[#111B15] pt-2.5 pr-1">
        {authUser ? (
          <div className="shadow-brutal-sm flex flex-col gap-1.5 border-[1.5px] border-[#111B15] bg-[#F0FAF3] px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <Cloud className="h-3.5 w-3.5 shrink-0 text-[#008A3C]" />
              <span className="truncate font-mono text-[10px] font-bold text-[#008A3C] uppercase">
                {cloudReady ? 'Cloud Sync On' : 'Syncing...'}
              </span>
            </div>
            <p className="truncate text-[11px] font-bold text-[#111B15]" title={authUser.email || ''}>
              {authUser.displayName || authUser.email}
            </p>
            {authUser.email && authUser.displayName && (
              <p className="truncate font-mono text-[9.5px] text-[#586B5F]">{authUser.email}</p>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={authBusy}
              className="mt-0.5 inline-flex min-h-[26px] items-center justify-center gap-1 border border-[#111B15] bg-white px-2 font-mono text-[10px] font-bold text-[#111B15] hover:bg-rose-50 hover:text-rose-800 disabled:opacity-60"
            >
              <LogOut className="h-3 w-3" />
              Sign Out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSignIn}
            disabled={!authReady || authBusy}
            className="shadow-brutal-sm flex min-h-[34px] w-full items-center justify-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-2.5 font-mono text-[10.5px] font-bold text-[#111B15] uppercase hover:bg-[#05E562] disabled:opacity-60"
          >
            <LogIn className="h-3.5 w-3.5 shrink-0" />
            <span>{authBusy ? 'Signing in...' : 'Sign in to Sync'}</span>
          </button>
        )}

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
            {authUser ? 'Cloud Account Synced' : `${t.localModeLabel} · Offline Only`}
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

          <div className="flex shrink-0 items-center gap-2">
            {authUser ? (
              <button
                type="button"
                onClick={() => handleNavigate('settings')}
                className="shadow-brutal-sm hidden min-h-[38px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-[#F0FAF3] px-3 font-mono text-[11px] font-bold text-[#008A3C] uppercase hover:bg-[#05E562] hover:text-[#111B15] sm:inline-flex"
                title={authUser.email || 'Account synced'}
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>{cloudReady ? 'Synced' : 'Syncing...'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={!authReady || authBusy}
                className="shadow-brutal-sm hidden min-h-[38px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-3 font-mono text-[11px] font-bold text-[#111B15] uppercase hover:bg-[#F0FAF3] disabled:opacity-60 sm:inline-flex"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{authBusy ? 'Signing in...' : 'Sign In'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNavigate('billing')}
              className="font-display shadow-brutal inline-flex min-h-[38px] shrink-0 items-center gap-1.5 border-2 border-[#111B15] bg-[#05E562] px-4 py-1.5 text-[0.9rem] font-bold tracking-[0.03em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white whitespace-nowrap"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              {t.newBillCta}
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 sm:px-7 sm:py-4">
          <div className="mx-auto max-w-[1440px]">
            {authUser && offerLocalImport && !importDismissed && hasMeaningfulData(localSnapshotRef.current) && (
              <div className="no-print shadow-brutal mb-4 flex flex-col gap-3 border-2 border-[#111B15] bg-[#F0FAF3] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5 text-xs text-[#111B15]">
                  <Upload className="mt-0.5 h-4 w-4 shrink-0 text-[#008A3C]" />
                  <div>
                    <p className="font-bold">Local data found on this device</p>
                    <p className="text-[#586B5F]">
                      Upload your existing local stock and bills into {authUser.email || 'your account'} so laptop and mobile stay synced.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRequestUploadLocal}
                    disabled={authBusy}
                    className="shadow-brutal-sm inline-flex min-h-[34px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-[#05E562] px-3 font-mono text-[11px] font-bold text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload to Cloud
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportDismissed(true)}
                    className="inline-flex min-h-[34px] items-center border-[1.5px] border-[#111B15] bg-white px-2.5 font-mono text-[11px] font-bold text-[#586B5F] hover:text-[#111B15]"
                  >
                    Later
                  </button>
                </div>
              </div>
            )}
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
                authUser={authUser}
                authReady={authReady}
                authBusy={authBusy}
                cloudReady={cloudReady}
                hasLocalData={hasMeaningfulData(localSnapshotRef.current)}
                offerLocalImport={offerLocalImport}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onUploadLocalToCloud={handleRequestUploadLocal}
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
