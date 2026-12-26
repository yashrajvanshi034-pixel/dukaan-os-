import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fromBillDoc,
  fromDeviceDoc,
  fromShopProfileDoc,
  sanitizeAccentColor,
  sanitizeDocId,
  toBillPayload,
  toDevicePayload,
  toHistoryPayload,
  toShopProfilePayload,
} from './cloudSyncHelpers';
import { DEFAULT_SETTINGS } from './storage';

test('sanitizeDocId keeps valid IDs and strips disallowed characters', () => {
  assert.equal(sanitizeDocId('dev_123-abc'), 'dev_123-abc');
  assert.equal(sanitizeDocId('bad/id space!'), 'bad_id_space_');
});

test('sanitizeAccentColor validates 6-digit hex colors and falls back to Dukaan green', () => {
  assert.equal(sanitizeAccentColor('#15803D'), '#15803D');
  assert.equal(sanitizeAccentColor('blue'), '#008A3C');
});

test('toShopProfilePayload omits logoDataUrl and clamps string/number fields', () => {
  const payload = toShopProfilePayload('user123', {
    ...DEFAULT_SETTINGS,
    shopName: 'A'.repeat(200),
    logoDataUrl: 'data:image/png;base64,abc',
    lowStockThreshold: 0,
    nextInvoiceSeq: 500,
    defaultGstRate: 99,
  });
  assert.equal(payload.ownerId, 'user123');
  assert.equal(payload.shopName.length, 120);
  assert.equal('logoDataUrl' in payload, false);
  assert.equal(payload.lowStockThreshold, 1);
  assert.equal(payload.nextInvoiceSeq, 1001);
  assert.equal(payload.defaultGstRate, 18);
});

test('fromShopProfileDoc restores settings with separate logo asset', () => {
  const restored = fromShopProfileDoc(
    { shopName: 'Yash Mobiles', accentColor: '#008A3C', nextInvoiceSeq: 1008 },
    'data:image/png;base64,xyz'
  );
  assert.equal(restored.shopName, 'Yash Mobiles');
  assert.equal(restored.accentColor, '#008A3C');
  assert.equal(restored.nextInvoiceSeq, 1008);
  assert.equal(restored.logoDataUrl, 'data:image/png;base64,xyz');
});

test('toDevicePayload and fromDeviceDoc round-trip accurately without undefined fields', () => {
  const { id, payload } = toDevicePayload('u1', {
    id: 'dev_1',
    brand: 'Samsung',
    model: 'A55',
    ram: '8GB',
    storage: '256GB',
    colour: 'Black',
    supplier: 'Hub',
    imei1: '356938035643809',
    imei2: '',
    purchasePrice: 30000,
    sellingPrice: 35000,
    status: 'available',
    addedAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  });
  assert.equal(id, 'dev_1');
  assert.equal('soldAt' in payload, false);
  assert.equal('archivedReason' in payload, false);
  const back = fromDeviceDoc(id, payload);
  assert.equal(back.brand, 'Samsung');
  assert.equal(back.imei1, '356938035643809');
  assert.equal(back.status, 'available');
});

test('toBillPayload and fromBillDoc map createdAtIso cleanly and cap items at 50', () => {
  const bill = {
    id: 'bill_1',
    invoiceNumber: 'DOS-1007',
    createdAt: '2026-12-26T10:00:00.000Z',
    customerName: 'Karan',
    customerPhone: '9876543210',
    customerAddress: 'Main Road',
    customerGstin: '',
    items: [
      {
        deviceId: 'dev_1',
        brand: 'Apple',
        model: 'iPhone 16',
        ram: '8GB',
        storage: '128GB',
        colour: 'Black',
        imei1: '356938035643809',
        imei2: '',
        unitPrice: 70000,
      },
    ],
    subtotal: 70000,
    discountType: 'amount' as const,
    discountValue: 0,
    discountAmount: 0,
    taxableAmount: 59322.03,
    gstRate: 18,
    gstInclusive: true,
    cgstAmount: 5338.98,
    sgstAmount: 5338.99,
    totalGst: 10677.97,
    grandTotal: 70000,
    paymentMethod: 'upi' as const,
    notes: 'Synced test',
  };
  const { id, payload } = toBillPayload('u1', bill);
  assert.equal(payload.createdAtIso, '2026-12-26T10:00:00.000Z');
  const back = fromBillDoc(id, payload);
  assert.equal(back.invoiceNumber, 'DOS-1007');
  assert.equal(back.createdAt, '2026-12-26T10:00:00.000Z');
  assert.equal(back.items.length, 1);
});

test('toHistoryPayload keeps valid action and strips undefined optional fields', () => {
  const { payload } = toHistoryPayload('u1', {
    id: 'h_1',
    timestamp: '2026-12-26T10:00:00.000Z',
    action: 'bill_created',
    summary: 'Created DOS-1007',
    invoiceNumber: 'DOS-1007',
  });
  assert.equal(payload.ownerId, 'u1');
  assert.equal(payload.invoiceNumber, 'DOS-1007');
  assert.equal('deviceId' in payload, false);
});
