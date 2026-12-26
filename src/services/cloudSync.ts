import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BackupPayload,
  Bill,
  DukaanStoreSnapshot,
  PendingScanItem,
  PhoneDevice,
  ShopSettings,
  StockHistoryEntry,
} from '../types/dukaan';
import {
  fromBillDoc,
  fromDeviceDoc,
  fromHistoryDoc,
  fromPendingDoc,
  fromShopProfileDoc,
  sanitizeDocId,
  toBillPayload,
  toDevicePayload,
  toHistoryPayload,
  toPendingPayload,
  toShopProfilePayload,
} from './cloudSyncHelpers';
import { DEFAULT_SETTINGS } from './storage';

const SHOP_COL = 'shops';
const DEVICES_SUB = 'devices';
const PENDING_SUB = 'pending';
const BILLS_SUB = 'bills';
const HISTORY_SUB = 'history';
const ASSETS_SUB = 'assets';
const LOGO_DOC_ID = 'logo';

export interface CloudCallbacks {
  onSettings: (settings: ShopSettings) => void;
  onDevices: (devices: PhoneDevice[]) => void;
  onPending: (pending: PendingScanItem[]) => void;
  onBills: (bills: Bill[]) => void;
  onHistory: (history: StockHistoryEntry[]) => void;
  onInitialLoadComplete: (hasExistingData: boolean) => void;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

export async function ensureShopProfile(
  uid: string,
  initialSettings?: ShopSettings
): Promise<{ exists: boolean; settings: ShopSettings }> {
  const path = `${SHOP_COL}/${uid}`;
  const ref = doc(db, SHOP_COL, uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const logoSnap = await getDoc(doc(db, SHOP_COL, uid, ASSETS_SUB, LOGO_DOC_ID));
      const logoData =
        logoSnap.exists() && typeof logoSnap.data().dataUrl === 'string'
          ? logoSnap.data().dataUrl
          : '';
      return {
        exists: true,
        settings: fromShopProfileDoc(snap.data() as Record<string, unknown>, logoData),
      };
    }

    const base = initialSettings ? { ...DEFAULT_SETTINGS, ...initialSettings } : { ...DEFAULT_SETTINGS };
    const profilePayload = toShopProfilePayload(uid, base);
    await setDoc(ref, {
      ...profilePayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      exists: false,
      settings: { ...base, logoDataUrl: '' },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToShopData(uid: string, callbacks: CloudCallbacks): () => void {
  let latestLogo = '';
  let latestProfile: Record<string, unknown> | null = null;
  let devicesLoaded = false;
  let billsLoaded = false;
  let pendingLoaded = false;
  let historyLoaded = false;
  let profileLoaded = false;
  let initialNotified = false;
  let sawAnyData = false;

  const checkInitial = () => {
    if (
      !initialNotified &&
      profileLoaded &&
      devicesLoaded &&
      billsLoaded &&
      pendingLoaded &&
      historyLoaded
    ) {
      initialNotified = true;
      callbacks.onInitialLoadComplete(sawAnyData);
    }
  };

  const emitSettings = () => {
    if (!latestProfile) return;
    callbacks.onSettings(fromShopProfileDoc(latestProfile, latestLogo));
  };

  const shopRef = doc(db, SHOP_COL, uid);
  const unsubShop = onSnapshot(
    shopRef,
    (snap) => {
      if (snap.exists()) {
        latestProfile = snap.data() as Record<string, unknown>;
        emitSettings();
      }
      profileLoaded = true;
      checkInitial();
    },
    (error) => handleFirestoreError(error, OperationType.GET, `${SHOP_COL}/${uid}`)
  );

  const logoRef = doc(db, SHOP_COL, uid, ASSETS_SUB, LOGO_DOC_ID);
  const unsubLogo = onSnapshot(
    logoRef,
    (snap) => {
      latestLogo =
        snap.exists() && typeof snap.data().dataUrl === 'string'
          ? snap.data().dataUrl
          : '';
      emitSettings();
    },
    (error) =>
      handleFirestoreError(error, OperationType.GET, `${SHOP_COL}/${uid}/${ASSETS_SUB}/${LOGO_DOC_ID}`)
  );

  const devicesPath = `${SHOP_COL}/${uid}/${DEVICES_SUB}`;
  const devicesQ = query(
    collection(db, SHOP_COL, uid, DEVICES_SUB),
    where('ownerId', '==', uid),
    limit(500)
  );
  const unsubDevices = onSnapshot(
    devicesQ,
    (snap) => {
      const rows = snap.docs
        .map((d) => fromDeviceDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
      if (rows.length > 0) sawAnyData = true;
      callbacks.onDevices(rows);
      devicesLoaded = true;
      checkInitial();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, devicesPath)
  );

  const pendingPath = `${SHOP_COL}/${uid}/${PENDING_SUB}`;
  const pendingQ = query(
    collection(db, SHOP_COL, uid, PENDING_SUB),
    where('ownerId', '==', uid),
    limit(200)
  );
  const unsubPending = onSnapshot(
    pendingQ,
    (snap) => {
      const rows = snap.docs
        .map((d) => fromPendingDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.scannedAt.localeCompare(a.scannedAt));
      if (rows.length > 0) sawAnyData = true;
      callbacks.onPending(rows);
      pendingLoaded = true;
      checkInitial();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, pendingPath)
  );

  const billsPath = `${SHOP_COL}/${uid}/${BILLS_SUB}`;
  const billsQ = query(
    collection(db, SHOP_COL, uid, BILLS_SUB),
    where('ownerId', '==', uid),
    limit(500)
  );
  const unsubBills = onSnapshot(
    billsQ,
    (snap) => {
      const rows = snap.docs
        .map((d) => fromBillDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      if (rows.length > 0) sawAnyData = true;
      callbacks.onBills(rows);
      billsLoaded = true;
      checkInitial();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, billsPath)
  );

  const historyPath = `${SHOP_COL}/${uid}/${HISTORY_SUB}`;
  const historyQ = query(
    collection(db, SHOP_COL, uid, HISTORY_SUB),
    where('ownerId', '==', uid),
    limit(300)
  );
  const unsubHistory = onSnapshot(
    historyQ,
    (snap) => {
      const rows = snap.docs
        .map((d) => fromHistoryDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      if (rows.length > 0) sawAnyData = true;
      callbacks.onHistory(rows);
      historyLoaded = true;
      checkInitial();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, historyPath)
  );

  return () => {
    unsubShop();
    unsubLogo();
    unsubDevices();
    unsubPending();
    unsubBills();
    unsubHistory();
  };
}

export async function cloudSaveSingleDevice(
  uid: string,
  device: PhoneDevice,
  historyEntry: StockHistoryEntry,
  consumePendingId?: string
): Promise<void> {
  const path = `${SHOP_COL}/${uid}/${DEVICES_SUB}`;
  try {
    const batch = writeBatch(db);
    const dev = toDevicePayload(uid, device);
    batch.set(doc(db, SHOP_COL, uid, DEVICES_SUB, dev.id), {
      ...dev.payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const hist = toHistoryPayload(uid, historyEntry);
    batch.set(doc(db, SHOP_COL, uid, HISTORY_SUB, hist.id), {
      ...hist.payload,
      createdAt: serverTimestamp(),
    });
    if (consumePendingId) {
      batch.delete(doc(db, SHOP_COL, uid, PENDING_SUB, sanitizeDocId(consumePendingId, 'pend')));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudAddPendingItems(uid: string, items: PendingScanItem[]): Promise<void> {
  if (items.length === 0) return;
  const path = `${SHOP_COL}/${uid}/${PENDING_SUB}`;
  try {
    for (const part of chunk(items, 400)) {
      const batch = writeBatch(db);
      for (const item of part) {
        const p = toPendingPayload(uid, item);
        batch.set(doc(db, SHOP_COL, uid, PENDING_SUB, p.id), {
          ...p.payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudRemovePendingItem(uid: string, pendingId: string): Promise<void> {
  const id = sanitizeDocId(pendingId, 'pend');
  const path = `${SHOP_COL}/${uid}/${PENDING_SUB}/${id}`;
  try {
    await deleteDoc(doc(db, SHOP_COL, uid, PENDING_SUB, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudClearPending(uid: string, pendingIds: string[]): Promise<void> {
  if (pendingIds.length === 0) return;
  const path = `${SHOP_COL}/${uid}/${PENDING_SUB}`;
  try {
    for (const part of chunk(pendingIds, 400)) {
      const batch = writeBatch(db);
      for (const rawId of part) {
        batch.delete(doc(db, SHOP_COL, uid, PENDING_SUB, sanitizeDocId(rawId, 'pend')));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudCommitPendingBatch(
  uid: string,
  createdDevices: PhoneDevice[],
  consumedPendingIds: string[],
  historyEntry: StockHistoryEntry
): Promise<void> {
  const path = `${SHOP_COL}/${uid}/${DEVICES_SUB}`;
  try {
    const batch = writeBatch(db);
    for (const device of createdDevices) {
      const dev = toDevicePayload(uid, device);
      batch.set(doc(db, SHOP_COL, uid, DEVICES_SUB, dev.id), {
        ...dev.payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const pid of consumedPendingIds) {
      batch.delete(doc(db, SHOP_COL, uid, PENDING_SUB, sanitizeDocId(pid, 'pend')));
    }
    const hist = toHistoryPayload(uid, historyEntry);
    batch.set(doc(db, SHOP_COL, uid, HISTORY_SUB, hist.id), {
      ...hist.payload,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudUpdateDevicePrice(
  uid: string,
  deviceId: string,
  purchasePrice: number,
  sellingPrice: number,
  historyEntry: StockHistoryEntry
): Promise<void> {
  const id = sanitizeDocId(deviceId, 'dev');
  const path = `${SHOP_COL}/${uid}/${DEVICES_SUB}/${id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, SHOP_COL, uid, DEVICES_SUB, id), {
      purchasePrice: Math.max(0, Number(purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      updatedAt: serverTimestamp(),
    });
    const hist = toHistoryPayload(uid, historyEntry);
    batch.set(doc(db, SHOP_COL, uid, HISTORY_SUB, hist.id), {
      ...hist.payload,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudArchiveDevice(
  uid: string,
  deviceId: string,
  archivedAt: string,
  archivedReason: string,
  historyEntry: StockHistoryEntry
): Promise<void> {
  const id = sanitizeDocId(deviceId, 'dev');
  const path = `${SHOP_COL}/${uid}/${DEVICES_SUB}/${id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, SHOP_COL, uid, DEVICES_SUB, id), {
      status: 'archived',
      archivedAt: archivedAt.slice(0, 40),
      archivedReason: archivedReason.slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    const hist = toHistoryPayload(uid, historyEntry);
    batch.set(doc(db, SHOP_COL, uid, HISTORY_SUB, hist.id), {
      ...hist.payload,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudRestoreDevice(
  uid: string,
  deviceId: string,
  historyEntry: StockHistoryEntry
): Promise<void> {
  const id = sanitizeDocId(deviceId, 'dev');
  const path = `${SHOP_COL}/${uid}/${DEVICES_SUB}/${id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, SHOP_COL, uid, DEVICES_SUB, id), {
      status: 'available',
      archivedAt: deleteField(),
      archivedReason: deleteField(),
      updatedAt: serverTimestamp(),
    });
    const hist = toHistoryPayload(uid, historyEntry);
    batch.set(doc(db, SHOP_COL, uid, HISTORY_SUB, hist.id), {
      ...hist.payload,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudCreateBill(
  uid: string,
  bill: Bill,
  soldUpdates: Array<{ deviceId: string; unitPrice: number; soldAt: string }>,
  historyEntries: StockHistoryEntry[],
  nextInvoiceSeq: number
): Promise<void> {
  const path = `${SHOP_COL}/${uid}/${BILLS_SUB}`;
  try {
    const batch = writeBatch(db);
    const b = toBillPayload(uid, bill);
    batch.set(doc(db, SHOP_COL, uid, BILLS_SUB, b.id), {
      ...b.payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const s of soldUpdates) {
      const devId = sanitizeDocId(s.deviceId, 'dev');
      batch.update(doc(db, SHOP_COL, uid, DEVICES_SUB, devId), {
        status: 'sold',
        sellingPrice: Math.max(0, Number(s.unitPrice) || 0),
        soldAt: s.soldAt.slice(0, 40),
        billId: b.id,
        updatedAt: serverTimestamp(),
      });
    }

    for (const entry of historyEntries) {
      const h = toHistoryPayload(uid, entry);
      batch.set(doc(db, SHOP_COL, uid, HISTORY_SUB, h.id), {
        ...h.payload,
        createdAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, SHOP_COL, uid), {
      nextInvoiceSeq: Math.max(1001, Math.round(nextInvoiceSeq)),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudSaveSettings(
  uid: string,
  settings: ShopSettings,
  historyEntry?: StockHistoryEntry
): Promise<void> {
  const path = `${SHOP_COL}/${uid}`;
  try {
    const profilePayload = toShopProfilePayload(uid, settings);
    const {
      ownerId: _owner,
      nextInvoiceSeq: _seq,
      ...editableFields
    } = profilePayload;
    void _owner;
    void _seq;

    const batch = writeBatch(db);
    batch.update(doc(db, SHOP_COL, uid), {
      ...editableFields,
      updatedAt: serverTimestamp(),
    });

    const logoRef = doc(db, SHOP_COL, uid, ASSETS_SUB, LOGO_DOC_ID);
    const trimmedLogo = (settings.logoDataUrl || '').slice(0, 490000);
    if (trimmedLogo) {
      batch.set(logoRef, {
        ownerId: uid,
        dataUrl: trimmedLogo,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.delete(logoRef);
    }

    if (historyEntry) {
      const h = toHistoryPayload(uid, historyEntry);
      batch.set(doc(db, SHOP_COL, uid, HISTORY_SUB, h.id), {
        ...h.payload,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateLanguage(uid: string, language: ShopSettings['language']): Promise<void> {
  const path = `${SHOP_COL}/${uid}`;
  try {
    await updateDoc(doc(db, SHOP_COL, uid), {
      language,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function deleteCollectionDocs(uid: string, subCol: string): Promise<void> {
  const q = query(collection(db, SHOP_COL, uid, subCol), where('ownerId', '==', uid), limit(500));
  const snap = await getDocs(q);
  if (snap.empty) return;
  for (const part of chunk(snap.docs, 400)) {
    const batch = writeBatch(db);
    for (const d of part) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }
}

export async function cloudResetAllData(uid: string): Promise<void> {
  const path = `${SHOP_COL}/${uid}`;
  try {
    await Promise.all([
      deleteCollectionDocs(uid, DEVICES_SUB),
      deleteCollectionDocs(uid, PENDING_SUB),
      deleteCollectionDocs(uid, BILLS_SUB),
      deleteCollectionDocs(uid, HISTORY_SUB),
    ]);
    const batch = writeBatch(db);
    const resetProfile = toShopProfilePayload(uid, DEFAULT_SETTINGS);
    const { ownerId: _owner, ...updatable } = resetProfile;
    void _owner;
    batch.update(doc(db, SHOP_COL, uid), {
      ...updatable,
      updatedAt: serverTimestamp(),
    });
    batch.delete(doc(db, SHOP_COL, uid, ASSETS_SUB, LOGO_DOC_ID));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudReplaceFromSnapshot(
  uid: string,
  payload: DukaanStoreSnapshot | BackupPayload,
  auditEntry?: StockHistoryEntry
): Promise<void> {
  const path = `${SHOP_COL}/${uid}`;
  try {
    await Promise.all([
      deleteCollectionDocs(uid, DEVICES_SUB),
      deleteCollectionDocs(uid, PENDING_SUB),
      deleteCollectionDocs(uid, BILLS_SUB),
      deleteCollectionDocs(uid, HISTORY_SUB),
    ]);

    const profile = toShopProfilePayload(uid, payload.settings);
    const { ownerId: _owner, ...updatable } = profile;
    void _owner;

    const profileBatch = writeBatch(db);
    profileBatch.update(doc(db, SHOP_COL, uid), {
      ...updatable,
      updatedAt: serverTimestamp(),
    });
    const logoRef = doc(db, SHOP_COL, uid, ASSETS_SUB, LOGO_DOC_ID);
    const trimmedLogo = (payload.settings.logoDataUrl || '').slice(0, 490000);
    if (trimmedLogo) {
      profileBatch.set(logoRef, {
        ownerId: uid,
        dataUrl: trimmedLogo,
        updatedAt: serverTimestamp(),
      });
    } else {
      profileBatch.delete(logoRef);
    }
    await profileBatch.commit();

    const ops: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];
    for (const d of payload.devices) {
      const p = toDevicePayload(uid, d);
      ops.push({
        col: DEVICES_SUB,
        id: p.id,
        data: { ...p.payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
    }
    for (const item of payload.pending) {
      const p = toPendingPayload(uid, item);
      ops.push({
        col: PENDING_SUB,
        id: p.id,
        data: { ...p.payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
    }
    for (const b of payload.bills) {
      const p = toBillPayload(uid, b);
      ops.push({
        col: BILLS_SUB,
        id: p.id,
        data: { ...p.payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
    }
    for (const h of payload.history) {
      const p = toHistoryPayload(uid, h);
      ops.push({
        col: HISTORY_SUB,
        id: p.id,
        data: { ...p.payload, createdAt: serverTimestamp() },
      });
    }
    if (auditEntry) {
      const p = toHistoryPayload(uid, auditEntry);
      ops.push({
        col: HISTORY_SUB,
        id: p.id,
        data: { ...p.payload, createdAt: serverTimestamp() },
      });
    }

    for (const part of chunk(ops, 400)) {
      const batch = writeBatch(db);
      for (const op of part) {
        batch.set(doc(db, SHOP_COL, uid, op.col, op.id), op.data);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
