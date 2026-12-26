import {
  Bill,
  BillItem,
  InvoiceFont,
  InvoiceTemplate,
  Language,
  PendingScanItem,
  PhoneDevice,
  ShopSettings,
  StockHistoryEntry,
} from '../types/dukaan';
import { DEFAULT_INVOICE_ACCENT, DEFAULT_SETTINGS } from './storage';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;

export function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value : fallback;
  return s.slice(0, maxLen);
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeDocId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (cleaned && SAFE_ID_RE.test(cleaned)) return cleaned;
  return `${fallbackPrefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function sanitizeAccentColor(color: unknown): string {
  const s = typeof color === 'string' ? color.trim() : '';
  return HEX_COLOR_RE.test(s) ? s : DEFAULT_INVOICE_ACCENT;
}

export function sanitizeTemplate(val: unknown): InvoiceTemplate {
  return val === 'modern' || val === 'compact' ? val : 'classic';
}

export function sanitizeFont(val: unknown): InvoiceFont {
  return val === 'serif' || val === 'mono' ? val : 'sans';
}

export function sanitizeLanguage(val: unknown): Language {
  return val === 'hi' || val === 'en' ? val : 'hinglish';
}

export function sanitizeGstRate(val: unknown): number {
  const n = Number(val);
  return n === 0 || n === 12 || n === 18 ? n : 18;
}

export function toShopProfilePayload(ownerId: string, settings: ShopSettings) {
  return {
    ownerId,
    shopName: clampString(settings.shopName, 120),
    tagline: clampString(settings.tagline, 160),
    ownerName: clampString(settings.ownerName || 'Shop Owner', 100),
    phone: clampString(settings.phone, 20),
    email: clampString(settings.email, 160),
    address: clampString(settings.address, 300),
    gstin: clampString(settings.gstin, 20),
    invoicePrefix: clampString(settings.invoicePrefix || 'DOS', 12),
    accentColor: sanitizeAccentColor(settings.accentColor),
    invoiceTemplate: sanitizeTemplate(settings.invoiceTemplate),
    invoiceFont: sanitizeFont(settings.invoiceFont),
    warrantyPolicy: clampString(settings.warrantyPolicy, 600),
    returnPolicy: clampString(settings.returnPolicy, 600),
    footerNote: clampString(settings.footerNote, 240),
    lowStockThreshold: clampNumber(settings.lowStockThreshold, 1, 100, 2),
    defaultGstRate: sanitizeGstRate(settings.defaultGstRate),
    language: sanitizeLanguage(settings.language),
    nextInvoiceSeq: clampNumber(Math.round(Number(settings.nextInvoiceSeq) || 1001), 1001, 100000000, 1001),
  };
}

export function fromShopProfileDoc(data: Record<string, unknown>, logoDataUrl = ''): ShopSettings {
  return {
    ...DEFAULT_SETTINGS,
    shopName: clampString(data.shopName, 120),
    tagline: clampString(data.tagline, 160),
    ownerName: clampString(data.ownerName, 100, 'Shop Owner'),
    phone: clampString(data.phone, 20),
    email: clampString(data.email, 160),
    address: clampString(data.address, 300),
    gstin: clampString(data.gstin, 20),
    invoicePrefix: clampString(data.invoicePrefix, 12, 'DOS'),
    accentColor: sanitizeAccentColor(data.accentColor),
    invoiceTemplate: sanitizeTemplate(data.invoiceTemplate),
    invoiceFont: sanitizeFont(data.invoiceFont),
    warrantyPolicy: clampString(data.warrantyPolicy, 600),
    returnPolicy: clampString(data.returnPolicy, 600),
    footerNote: clampString(data.footerNote, 240),
    logoDataUrl: clampString(logoDataUrl, 490000),
    lowStockThreshold: clampNumber(data.lowStockThreshold, 1, 100, 2),
    defaultGstRate: sanitizeGstRate(data.defaultGstRate),
    language: sanitizeLanguage(data.language),
    nextInvoiceSeq: clampNumber(data.nextInvoiceSeq, 1001, 100000000, 1001),
  };
}

export function toDevicePayload(ownerId: string, device: PhoneDevice) {
  const id = sanitizeDocId(device.id, 'dev');
  const payload: Record<string, unknown> = {
    id,
    ownerId,
    brand: clampString(device.brand.trim() || 'Unknown', 80),
    model: clampString(device.model.trim() || 'Model', 120),
    ram: clampString(device.ram, 30),
    storage: clampString(device.storage, 30),
    colour: clampString(device.colour, 60),
    supplier: clampString(device.supplier, 120),
    imei1: clampString(device.imei1.trim(), 20),
    imei2: clampString(device.imei2.trim(), 20),
    purchasePrice: clampNumber(device.purchasePrice, 0, 100000000, 0),
    sellingPrice: clampNumber(device.sellingPrice, 0, 100000000, 0),
    status: device.status === 'sold' || device.status === 'archived' ? device.status : 'available',
    addedAt: clampString(device.addedAt || new Date().toISOString(), 40),
  };
  if (device.soldAt) payload.soldAt = clampString(device.soldAt, 40);
  if (device.billId) payload.billId = clampString(device.billId, 128);
  if (device.archivedAt) payload.archivedAt = clampString(device.archivedAt, 40);
  if (device.archivedReason) payload.archivedReason = clampString(device.archivedReason, 300);
  if (device.notes) payload.notes = clampString(device.notes, 300);
  return { id, payload };
}

export function fromDeviceDoc(id: string, data: Record<string, unknown>): PhoneDevice {
  const addedAt = clampString(data.addedAt, 40, new Date().toISOString());
  const updatedRaw = data.updatedAt as { toDate?: () => Date } | string | undefined;
  const updatedAt =
    typeof updatedRaw === 'string'
      ? updatedRaw
      : updatedRaw && typeof updatedRaw.toDate === 'function'
      ? updatedRaw.toDate().toISOString()
      : addedAt;
  const statusRaw = data.status;
  return {
    id,
    brand: clampString(data.brand, 80),
    model: clampString(data.model, 120),
    ram: clampString(data.ram, 30),
    storage: clampString(data.storage, 30),
    colour: clampString(data.colour, 60),
    supplier: clampString(data.supplier, 120),
    imei1: clampString(data.imei1, 20),
    imei2: clampString(data.imei2, 20),
    purchasePrice: clampNumber(data.purchasePrice, 0, 100000000, 0),
    sellingPrice: clampNumber(data.sellingPrice, 0, 100000000, 0),
    status: statusRaw === 'sold' || statusRaw === 'archived' ? statusRaw : 'available',
    addedAt,
    updatedAt,
    soldAt: data.soldAt ? clampString(data.soldAt, 40) : undefined,
    billId: data.billId ? clampString(data.billId, 128) : undefined,
    archivedAt: data.archivedAt ? clampString(data.archivedAt, 40) : undefined,
    archivedReason: data.archivedReason ? clampString(data.archivedReason, 300) : undefined,
    notes: data.notes ? clampString(data.notes, 300) : undefined,
  };
}

export function toPendingPayload(ownerId: string, item: PendingScanItem) {
  const id = sanitizeDocId(item.id, 'pend');
  const payload: Record<string, unknown> = {
    id,
    ownerId,
    brand: clampString(item.brand, 80),
    model: clampString(item.model, 120),
    ram: clampString(item.ram, 30),
    storage: clampString(item.storage, 30),
    colour: clampString(item.colour, 60),
    supplier: clampString(item.supplier, 120),
    imei1: clampString(item.imei1.trim(), 20),
    imei2: clampString(item.imei2.trim(), 20),
    purchasePrice: clampNumber(item.purchasePrice, 0, 100000000, 0),
    sellingPrice: clampNumber(item.sellingPrice, 0, 100000000, 0),
    scannedAt: clampString(item.scannedAt || new Date().toISOString(), 40),
  };
  if (item.rawInput) payload.rawInput = clampString(item.rawInput, 200);
  return { id, payload };
}

export function fromPendingDoc(id: string, data: Record<string, unknown>): PendingScanItem {
  return {
    id,
    brand: clampString(data.brand, 80),
    model: clampString(data.model, 120),
    ram: clampString(data.ram, 30),
    storage: clampString(data.storage, 30),
    colour: clampString(data.colour, 60),
    supplier: clampString(data.supplier, 120),
    imei1: clampString(data.imei1, 20),
    imei2: clampString(data.imei2, 20),
    purchasePrice: clampNumber(data.purchasePrice, 0, 100000000, 0),
    sellingPrice: clampNumber(data.sellingPrice, 0, 100000000, 0),
    scannedAt: clampString(data.scannedAt, 40, new Date().toISOString()),
    rawInput: data.rawInput ? clampString(data.rawInput, 200) : undefined,
  };
}

function sanitizeBillItem(item: BillItem): BillItem {
  return {
    deviceId: clampString(item.deviceId, 128),
    brand: clampString(item.brand, 80),
    model: clampString(item.model, 120),
    ram: clampString(item.ram, 30),
    storage: clampString(item.storage, 30),
    colour: clampString(item.colour, 60),
    imei1: clampString(item.imei1, 20),
    imei2: clampString(item.imei2, 20),
    unitPrice: clampNumber(item.unitPrice, 0, 100000000, 0),
  };
}

export function toBillPayload(ownerId: string, bill: Bill) {
  const id = sanitizeDocId(bill.id, 'bill');
  const items = bill.items.slice(0, 50).map(sanitizeBillItem);
  return {
    id,
    payload: {
      id,
      ownerId,
      invoiceNumber: clampString(bill.invoiceNumber || 'DOS-1001', 40),
      createdAtIso: clampString(bill.createdAt || new Date().toISOString(), 40),
      customerName: clampString(bill.customerName.trim() || 'Customer', 120),
      customerPhone: clampString(bill.customerPhone, 20),
      customerAddress: clampString(bill.customerAddress, 300),
      customerGstin: clampString(bill.customerGstin, 20),
      items,
      subtotal: clampNumber(bill.subtotal, 0, 1000000000, 0),
      discountType: bill.discountType === 'percent' ? 'percent' : 'amount',
      discountValue: clampNumber(bill.discountValue, 0, 1000000000, 0),
      discountAmount: clampNumber(bill.discountAmount, 0, 1000000000, 0),
      taxableAmount: clampNumber(bill.taxableAmount, 0, 1000000000, 0),
      gstRate: clampNumber(bill.gstRate, 0, 28, 0),
      gstInclusive: Boolean(bill.gstInclusive),
      cgstAmount: clampNumber(bill.cgstAmount, 0, 1000000000, 0),
      sgstAmount: clampNumber(bill.sgstAmount, 0, 1000000000, 0),
      totalGst: clampNumber(bill.totalGst, 0, 1000000000, 0),
      grandTotal: clampNumber(bill.grandTotal, 0, 1000000000, 0),
      paymentMethod:
        bill.paymentMethod === 'cash' ||
        bill.paymentMethod === 'card' ||
        bill.paymentMethod === 'emi'
          ? bill.paymentMethod
          : 'upi',
      notes: clampString(bill.notes, 300),
    },
  };
}

export function fromBillDoc(id: string, data: Record<string, unknown>): Bill {
  const rawItems = Array.isArray(data.items) ? (data.items as BillItem[]) : [];
  return {
    id,
    invoiceNumber: clampString(data.invoiceNumber, 40),
    createdAt: clampString(data.createdAtIso, 40, new Date().toISOString()),
    customerName: clampString(data.customerName, 120),
    customerPhone: clampString(data.customerPhone, 20),
    customerAddress: clampString(data.customerAddress, 300),
    customerGstin: clampString(data.customerGstin, 20),
    items: rawItems.map(sanitizeBillItem),
    subtotal: clampNumber(data.subtotal, 0, 1000000000, 0),
    discountType: data.discountType === 'percent' ? 'percent' : 'amount',
    discountValue: clampNumber(data.discountValue, 0, 1000000000, 0),
    discountAmount: clampNumber(data.discountAmount, 0, 1000000000, 0),
    taxableAmount: clampNumber(data.taxableAmount, 0, 1000000000, 0),
    gstRate: clampNumber(data.gstRate, 0, 28, 0),
    gstInclusive: Boolean(data.gstInclusive),
    cgstAmount: clampNumber(data.cgstAmount, 0, 1000000000, 0),
    sgstAmount: clampNumber(data.sgstAmount, 0, 1000000000, 0),
    totalGst: clampNumber(data.totalGst, 0, 1000000000, 0),
    grandTotal: clampNumber(data.grandTotal, 0, 1000000000, 0),
    paymentMethod:
      data.paymentMethod === 'cash' || data.paymentMethod === 'card' || data.paymentMethod === 'emi'
        ? data.paymentMethod
        : 'upi',
    notes: clampString(data.notes, 300),
  };
}

const VALID_ACTIONS = new Set<StockHistoryEntry['action']>([
  'added',
  'bulk_added',
  'sold',
  'price_updated',
  'archived',
  'restored',
  'bill_created',
  'settings_updated',
  'backup_restored',
  'data_reset',
]);

export function toHistoryPayload(ownerId: string, entry: StockHistoryEntry) {
  const id = sanitizeDocId(entry.id, 'hist');
  const payload: Record<string, unknown> = {
    id,
    ownerId,
    timestamp: clampString(entry.timestamp || new Date().toISOString(), 40),
    action: VALID_ACTIONS.has(entry.action) ? entry.action : 'added',
    summary: clampString(entry.summary.trim() || 'Activity logged', 240),
  };
  if (entry.deviceId) payload.deviceId = clampString(entry.deviceId, 128);
  if (entry.imei) payload.imei = clampString(entry.imei, 20);
  if (entry.billId) payload.billId = clampString(entry.billId, 128);
  if (entry.invoiceNumber) payload.invoiceNumber = clampString(entry.invoiceNumber, 40);
  if (entry.details) payload.details = clampString(entry.details, 400);
  return { id, payload };
}

export function fromHistoryDoc(id: string, data: Record<string, unknown>): StockHistoryEntry {
  const action = data.action as StockHistoryEntry['action'];
  return {
    id,
    timestamp: clampString(data.timestamp, 40, new Date().toISOString()),
    action: VALID_ACTIONS.has(action) ? action : 'added',
    summary: clampString(data.summary, 240),
    deviceId: data.deviceId ? clampString(data.deviceId, 128) : undefined,
    imei: data.imei ? clampString(data.imei, 20) : undefined,
    billId: data.billId ? clampString(data.billId, 128) : undefined,
    invoiceNumber: data.invoiceNumber ? clampString(data.invoiceNumber, 40) : undefined,
    details: data.details ? clampString(data.details, 400) : undefined,
  };
}
