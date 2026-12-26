export type Language = 'hinglish' | 'hi' | 'en';

export type PageId =
  | 'dashboard'
  | 'stock'
  | 'quickscan'
  | 'billing'
  | 'reports'
  | 'invoice'
  | 'settings';

export type DeviceStatus = 'available' | 'sold' | 'archived';

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'emi';

export type DiscountType = 'amount' | 'percent';

export type HistoryAction =
  | 'added'
  | 'bulk_added'
  | 'sold'
  | 'price_updated'
  | 'archived'
  | 'restored'
  | 'bill_created'
  | 'settings_updated'
  | 'backup_restored'
  | 'data_reset';

export interface PhoneDevice {
  id: string;
  brand: string;
  model: string;
  ram: string;
  storage: string;
  colour: string;
  supplier: string;
  imei1: string;
  imei2: string;
  purchasePrice: number;
  sellingPrice: number;
  status: DeviceStatus;
  addedAt: string;
  updatedAt: string;
  soldAt?: string;
  billId?: string;
  archivedAt?: string;
  archivedReason?: string;
  notes?: string;
}

export interface PendingScanItem {
  id: string;
  brand: string;
  model: string;
  ram: string;
  storage: string;
  colour: string;
  supplier: string;
  imei1: string;
  imei2: string;
  purchasePrice: number;
  sellingPrice: number;
  scannedAt: string;
  rawInput?: string;
}

export interface BillItem {
  deviceId: string;
  brand: string;
  model: string;
  ram: string;
  storage: string;
  colour: string;
  imei1: string;
  imei2: string;
  unitPrice: number;
}

export interface Bill {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerGstin: string;
  items: BillItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxableAmount: number;
  gstRate: number;
  gstInclusive: boolean;
  cgstAmount: number;
  sgstAmount: number;
  totalGst: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  notes: string;
}

export type InvoiceTemplate = 'classic' | 'modern' | 'compact';

export type InvoiceFont = 'sans' | 'serif' | 'mono';

export interface ShopSettings {
  shopName: string;
  tagline: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
  gstin: string;
  invoicePrefix: string;
  accentColor: string;
  invoiceTemplate?: InvoiceTemplate;
  invoiceFont?: InvoiceFont;
  warrantyPolicy: string;
  returnPolicy: string;
  footerNote: string;
  logoDataUrl: string;
  lowStockThreshold: number;
  defaultGstRate: number;
  language: Language;
  nextInvoiceSeq: number;
}

export interface StockHistoryEntry {
  id: string;
  timestamp: string;
  action: HistoryAction;
  summary: string;
  deviceId?: string;
  imei?: string;
  billId?: string;
  invoiceNumber?: string;
  details?: string;
}

export interface BackupPayload {
  app: 'DukaanOS';
  schemaVersion: number;
  exportedAt: string;
  devices: PhoneDevice[];
  pending: PendingScanItem[];
  bills: Bill[];
  history: StockHistoryEntry[];
  settings: ShopSettings;
}

export interface StockDefaults {
  brand: string;
  model: string;
  ram: string;
  storage: string;
  colour: string;
  supplier: string;
  purchasePrice: number;
  sellingPrice: number;
}

export interface DukaanStoreSnapshot {
  devices: PhoneDevice[];
  pending: PendingScanItem[];
  bills: Bill[];
  history: StockHistoryEntry[];
  settings: ShopSettings;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
  requireReason?: boolean;
  reasonPlaceholder?: string;
  onConfirm: (reason?: string) => void;
}
