import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptySnapshot, DEFAULT_SETTINGS, dukaanStorage } from './storage';
import { buildValidImei } from '../utils/imei';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mock = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true,
  });
  return store;
}

test('createEmptySnapshot returns clean empty workspace with no prototype details', () => {
  const empty = createEmptySnapshot();
  assert.deepEqual(empty.devices, []);
  assert.deepEqual(empty.pending, []);
  assert.deepEqual(empty.bills, []);
  assert.deepEqual(empty.history, []);
  assert.equal(empty.settings.shopName, '');
  assert.equal(empty.settings.phone, '');
  assert.equal(empty.settings.email, '');
  assert.equal(empty.settings.address, '');
  assert.equal(empty.settings.gstin, '');
  assert.equal(empty.settings.nextInvoiceSeq, 1001);
});

test('loadAll purges pre-existing prototype and legacy keys once', () => {
  const raw = installMemoryLocalStorage();
  raw.set('dukaanos_v2_initialized', '1');
  raw.set(
    'dukaanos_v2_devices',
    JSON.stringify([{ id: 'dev_seed_1', brand: 'Samsung', model: 'Galaxy A55 5G' }])
  );
  raw.set(
    'dukaanos_v2_bills',
    JSON.stringify([{ id: 'bill_seed_1', invoiceNumber: 'DOS-1003' }])
  );
  raw.set(
    'dukaanos_v2_history',
    JSON.stringify([{ id: 'hist_seed_1', summary: 'Sold to Rahul Verma' }])
  );
  raw.set(
    'dukaanos_v2_settings',
    JSON.stringify({ shopName: 'Sharma Mobile & Electronics', nextInvoiceSeq: 1004 })
  );
  raw.set('dukaanOS_inventory_v1', JSON.stringify([{ id: 'legacy_1' }]));
  raw.set('dukaanOS_pending_v1', JSON.stringify([{ imei1: '123456789012345' }]));
  raw.set('dukaanOS_shopName', 'Old Prototype Shop');

  const loaded = dukaanStorage.loadAll();

  assert.deepEqual(loaded.devices, []);
  assert.deepEqual(loaded.pending, []);
  assert.deepEqual(loaded.bills, []);
  assert.deepEqual(loaded.history, []);
  assert.equal(loaded.settings.shopName, '');
  assert.equal(loaded.settings.nextInvoiceSeq, 1001);
  assert.equal(raw.get('dukaanOS_inventory_v1'), undefined);
  assert.equal(raw.get('dukaanOS_pending_v1'), undefined);
  assert.equal(raw.get('dukaanOS_shopName'), undefined);
  assert.equal(raw.get('dukaanos_v3_clean_reset'), '1');
});

test('loadAll preserves user data saved after initial clean reset', () => {
  installMemoryLocalStorage();
  const initial = dukaanStorage.loadAll();
  assert.equal(initial.devices.length, 0);

  const imei1 = buildValidImei('35123456789012');
  const updated = {
    ...initial,
    devices: [
      {
        id: 'user_dev_1',
        brand: 'Nokia',
        model: 'G42 5G',
        ram: '6GB',
        storage: '128GB',
        colour: 'Grey',
        supplier: 'Direct',
        imei1,
        imei2: '',
        purchasePrice: 11000,
        sellingPrice: 12999,
        status: 'available' as const,
        addedAt: '2026-12-23T00:00:00.000Z',
        updatedAt: '2026-12-23T00:00:00.000Z',
      },
    ],
    settings: { ...DEFAULT_SETTINGS, shopName: 'My Real Store' },
  };
  dukaanStorage.saveAll(updated);

  const reloaded = dukaanStorage.loadAll();
  assert.equal(reloaded.devices.length, 1);
  assert.equal(reloaded.devices[0]?.id, 'user_dev_1');
  assert.equal(reloaded.settings.shopName, 'My Real Store');
});

test('resetAllData wipes user data and legacy keys back to empty state', () => {
  const raw = installMemoryLocalStorage();
  dukaanStorage.loadAll();
  dukaanStorage.saveAll({
    devices: [
      {
        id: 'user_dev_2',
        brand: 'Motorola',
        model: 'G85 5G',
        ram: '8GB',
        storage: '128GB',
        colour: 'Blue',
        supplier: '',
        imei1: buildValidImei('35987654321098'),
        imei2: '',
        purchasePrice: 15000,
        sellingPrice: 17999,
        status: 'available',
        addedAt: '2026-12-23T00:00:00.000Z',
        updatedAt: '2026-12-23T00:00:00.000Z',
      },
    ],
    pending: [],
    bills: [],
    history: [
      {
        id: 'hist_1',
        timestamp: '2026-12-23T00:00:00.000Z',
        action: 'added',
        summary: 'Added Motorola G85 5G',
      },
    ],
    settings: { ...DEFAULT_SETTINGS, shopName: 'My Real Store', nextInvoiceSeq: 1020 },
  });
  raw.set('dukaanOS_inventory_v1', '[]');

  const reset = dukaanStorage.resetAllData();
  assert.deepEqual(reset.devices, []);
  assert.deepEqual(reset.pending, []);
  assert.deepEqual(reset.bills, []);
  assert.deepEqual(reset.history, []);
  assert.equal(reset.settings.shopName, '');
  assert.equal(reset.settings.nextInvoiceSeq, 1001);
  assert.equal(reset.settings.accentColor, '#008A3C');
  assert.equal(raw.get('dukaanOS_inventory_v1'), undefined);
});

test('loadAll migrates old default blue invoice accent to green once', () => {
  const raw = installMemoryLocalStorage();
  raw.set('dukaanos_v3_clean_reset', '1');
  raw.set('dukaanos_v2_settings', JSON.stringify({ accentColor: '#4F46E5' }));

  const migrated = dukaanStorage.loadAll();
  assert.equal(migrated.settings.accentColor, '#008A3C');
  assert.equal(raw.get('dukaanos_v4_green_invoice'), '1');

  // User custom choice should be preserved on subsequent loads
  raw.set('dukaanos_v2_settings', JSON.stringify({ accentColor: '#B91C1C' }));
  const custom = dukaanStorage.loadAll();
  assert.equal(custom.settings.accentColor, '#B91C1C');
});
