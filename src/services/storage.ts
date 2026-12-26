import {
  BackupPayload,
  Bill,
  DukaanStoreSnapshot,
  PendingScanItem,
  PhoneDevice,
  ShopSettings,
  StockHistoryEntry,
} from '../types/dukaan';
import { isValidImei } from '../utils/imei';

/**
 * Storage keys organized cleanly so a future REST/Firebase repository can
 * replace these methods without touching UI components.
 */
const KEYS = {
  devices: 'dukaanos_v2_devices',
  pending: 'dukaanos_v2_pending',
  bills: 'dukaanos_v2_bills',
  history: 'dukaanos_v2_history',
  settings: 'dukaanos_v2_settings',
  initialized: 'dukaanos_v2_initialized',
  cleanReset: 'dukaanos_v3_clean_reset',
  greenInvoiceMigrated: 'dukaanos_v4_green_invoice',
  // Legacy keys from earlier HTML prototype (purged on reset)
  legacyInventory: 'dukaanOS_inventory_v1',
  legacyPending: 'dukaanOS_pending_v1',
  legacyShopName: 'dukaanOS_shopName',
};

export const LEGACY_DEFAULT_ACCENT = '#4F46E5';
export const DEFAULT_INVOICE_ACCENT = '#008A3C';

export const SCHEMA_VERSION = 3;

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: '',
  tagline: '',
  ownerName: 'Shop Owner',
  phone: '',
  email: '',
  address: '',
  gstin: '',
  invoicePrefix: 'DOS',
  accentColor: DEFAULT_INVOICE_ACCENT,
  invoiceTemplate: 'classic',
  invoiceFont: 'sans',
  warrantyPolicy: '',
  returnPolicy: '',
  footerNote: '',
  logoDataUrl: '',
  lowStockThreshold: 2,
  defaultGstRate: 18,
  language: 'hinglish',
  nextInvoiceSeq: 1001,
};

export function createEmptySnapshot(): DukaanStoreSnapshot {
  return {
    devices: [],
    pending: [],
    bills: [],
    history: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function removeLegacyPrototypeKeys(): void {
  localStorage.removeItem(KEYS.legacyInventory);
  localStorage.removeItem(KEYS.legacyPending);
  localStorage.removeItem(KEYS.legacyShopName);
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const dukaanStorage = {
  loadAll(): DukaanStoreSnapshot {
    const cleanInit = localStorage.getItem(KEYS.cleanReset);
    if (!cleanInit) {
      removeLegacyPrototypeKeys();
      const empty = createEmptySnapshot();
      this.saveAll(empty);
      localStorage.setItem(KEYS.initialized, '1');
      localStorage.setItem(KEYS.cleanReset, '1');
      localStorage.setItem(KEYS.greenInvoiceMigrated, '1');
      return empty;
    }

    const devices = safeParse<PhoneDevice[]>(localStorage.getItem(KEYS.devices), []);
    const pending = safeParse<PendingScanItem[]>(localStorage.getItem(KEYS.pending), []);
    const bills = safeParse<Bill[]>(localStorage.getItem(KEYS.bills), []);
    const history = safeParse<StockHistoryEntry[]>(localStorage.getItem(KEYS.history), []);
    const storedSettings = safeParse<Partial<ShopSettings>>(localStorage.getItem(KEYS.settings), {});

    const settings: ShopSettings = { ...DEFAULT_SETTINGS, ...storedSettings };
    if (!localStorage.getItem(KEYS.greenInvoiceMigrated)) {
      if (!settings.accentColor || settings.accentColor.toUpperCase() === LEGACY_DEFAULT_ACCENT) {
        settings.accentColor = DEFAULT_INVOICE_ACCENT;
        localStorage.setItem(KEYS.settings, JSON.stringify(settings));
      }
      localStorage.setItem(KEYS.greenInvoiceMigrated, '1');
    }

    return {
      devices,
      pending,
      bills,
      history,
      settings,
    };
  },

  saveAll(snapshot: DukaanStoreSnapshot): void {
    localStorage.setItem(KEYS.devices, JSON.stringify(snapshot.devices));
    localStorage.setItem(KEYS.pending, JSON.stringify(snapshot.pending));
    localStorage.setItem(KEYS.bills, JSON.stringify(snapshot.bills));
    localStorage.setItem(KEYS.history, JSON.stringify(snapshot.history));
    localStorage.setItem(KEYS.settings, JSON.stringify(snapshot.settings));
  },

  saveDevices(devices: PhoneDevice[]): void {
    localStorage.setItem(KEYS.devices, JSON.stringify(devices));
  },

  savePending(pending: PendingScanItem[]): void {
    localStorage.setItem(KEYS.pending, JSON.stringify(pending));
  },

  saveBills(bills: Bill[]): void {
    localStorage.setItem(KEYS.bills, JSON.stringify(bills));
  },

  saveHistory(history: StockHistoryEntry[]): void {
    localStorage.setItem(KEYS.history, JSON.stringify(history));
  },

  saveSettings(settings: ShopSettings): void {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  },

  createBackupPayload(snapshot: DukaanStoreSnapshot): BackupPayload {
    return {
      app: 'DukaanOS',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      devices: snapshot.devices,
      pending: snapshot.pending,
      bills: snapshot.bills,
      history: snapshot.history,
      settings: snapshot.settings,
    };
  },

  validateBackupJson(rawText: string): { ok: true; data: BackupPayload } | { ok: false; error: string } {
    try {
      const parsed = JSON.parse(rawText) as Partial<BackupPayload>;
      if (!parsed || parsed.app !== 'DukaanOS' || !Array.isArray(parsed.devices)) {
        return { ok: false, error: 'Invalid DukaanOS backup file format.' };
      }

      // Sanity check IMEIs inside backup
      const seen = new Set<string>();
      for (const dev of parsed.devices) {
        if (!dev.imei1 || !isValidImei(String(dev.imei1))) {
          return { ok: false, error: `Invalid IMEI found in backup: ${dev.imei1 || 'empty'}` };
        }
        if (seen.has(dev.imei1)) {
          return { ok: false, error: `Duplicate IMEI found in backup: ${dev.imei1}` };
        }
        seen.add(dev.imei1);
        if (dev.imei2) {
          if (!isValidImei(String(dev.imei2))) {
            return { ok: false, error: `Invalid IMEI 2 found in backup: ${dev.imei2}` };
          }
          if (seen.has(dev.imei2)) {
            return { ok: false, error: `Duplicate IMEI 2 found in backup: ${dev.imei2}` };
          }
          seen.add(dev.imei2);
        }
      }

      return {
        ok: true,
        data: {
          app: 'DukaanOS',
          schemaVersion: parsed.schemaVersion || SCHEMA_VERSION,
          exportedAt: parsed.exportedAt || new Date().toISOString(),
          devices: parsed.devices,
          pending: Array.isArray(parsed.pending) ? parsed.pending : [],
          bills: Array.isArray(parsed.bills) ? parsed.bills : [],
          history: Array.isArray(parsed.history) ? parsed.history : [],
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        },
      };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  },

  resetAllData(): DukaanStoreSnapshot {
    removeLegacyPrototypeKeys();
    const empty = createEmptySnapshot();
    this.saveAll(empty);
    localStorage.setItem(KEYS.initialized, '1');
    localStorage.setItem(KEYS.cleanReset, '1');
    localStorage.setItem(KEYS.greenInvoiceMigrated, '1');
    return empty;
  },
};
