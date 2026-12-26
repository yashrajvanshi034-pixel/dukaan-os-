import { PhoneDevice } from '../types/dukaan';

/**
 * Compute Luhn check digit for a 14-digit IMEI prefix.
 */
export function computeImeiCheckDigit(first14: string): string {
  const digits = first14.replace(/\D/g, '').slice(0, 14);
  if (digits.length !== 14) return '0';
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let n = Number(digits[i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return String((10 - (sum % 10)) % 10);
}

/**
 * Generate a mathematically valid 15-digit IMEI (passes Luhn check).
 */
export function buildValidImei(first14: string): string {
  const clean = first14.replace(/\D/g, '').slice(0, 14);
  return clean + computeImeiCheckDigit(clean);
}

/**
 * Validate a 15-digit IMEI using the standard Luhn algorithm.
 */
export function isValidImei(value: string): boolean {
  const clean = value.trim();
  if (!/^\d{15}$/.test(clean)) return false;

  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let n = Number(clean[i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

/**
 * Extract the best 15-digit IMEI candidate from raw USB barcode scanner strings.
 * Handles formats like:
 * - "356938035643809"
 * - "IMEI:356938035643809"
 * - "IMEI1 356938035643809 / SN:ABC123"
 * - "3569-3803-5643-809"
 */
export function extractImei(raw: string): { imei: string; extractedFromDirty: boolean } {
  const trimmed = raw.trim();
  if (/^\d{15}$/.test(trimmed)) {
    return { imei: trimmed, extractedFromDirty: false };
  }

  // First try matching any exact 15-digit token (preferring Luhn-valid ones)
  const matches = trimmed.match(/(?<!\d)\d{15}(?!\d)/g) || [];
  const validMatch = matches.find((m) => isValidImei(m));
  if (validMatch) {
    return { imei: validMatch, extractedFromDirty: true };
  }
  const firstMatch = matches[0];
  if (firstMatch) {
    return { imei: firstMatch, extractedFromDirty: true };
  }

  // Fallback: handle formatted separators like spaces or hyphens (e.g. 3569-3803-5643-809)
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length === 15) {
    return { imei: digitsOnly, extractedFromDirty: trimmed !== digitsOnly };
  }

  // If longer string contains digits, scan sliding 15-digit windows for a Luhn-valid IMEI
  if (digitsOnly.length > 15) {
    for (let i = 0; i <= digitsOnly.length - 15; i++) {
      const candidate = digitsOnly.slice(i, i + 15);
      if (isValidImei(candidate)) {
        return { imei: candidate, extractedFromDirty: true };
      }
    }
    return { imei: digitsOnly.slice(0, 15), extractedFromDirty: true };
  }

  return { imei: digitsOnly, extractedFromDirty: trimmed !== digitsOnly };
}

/**
 * Format rupee amounts using Indian numbering system (e.g., ₹1,24,500).
 */
export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return (
    '₹' +
    safe.toLocaleString('en-IN', {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    })
  );
}

/**
 * Format ISO timestamp into compact readable date/time.
 */
export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

/**
 * Check if an ISO date falls on today's local calendar date.
 */
export function isToday(iso?: string): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/**
 * Safe UUID generator fallback for older mobile browsers.
 */
export function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
}

/**
 * Validate Indian mobile number (10 digits starting with 6-9).
 */
export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return true; // optional field check handled separately
  return /^[6-9]\d{9}$/.test(digits);
}

/**
 * Validate Indian GSTIN format (15 alphanumeric characters).
 */
export function isValidGstin(gstin: string): boolean {
  const clean = gstin.trim().toUpperCase();
  if (!clean) return true; // optional
  return /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}Z[A-Z\d]{1}$/.test(clean);
}

/**
 * Escape CSV cell value properly.
 */
function csvCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Build CSV content for stock inventory export.
 */
export function devicesToCsv(devices: PhoneDevice[]): string {
  const headers = [
    'Brand',
    'Model',
    'RAM',
    'Storage',
    'Colour',
    'IMEI 1',
    'IMEI 2',
    'Supplier',
    'Purchase Price',
    'Selling Price',
    'Status',
    'Added At',
    'Sold At',
  ];
  const rows = devices.map((d) =>
    [
      d.brand,
      d.model,
      d.ram,
      d.storage,
      d.colour,
      `="${d.imei1}"`, // preserve 15 digits in Excel
      d.imei2 ? `="${d.imei2}"` : '',
      d.supplier,
      d.purchasePrice,
      d.sellingPrice,
      d.status,
      d.addedAt,
      d.soldAt || '',
    ]
      .map(csvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

/**
 * Trigger a browser download for text/JSON/CSV files.
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
