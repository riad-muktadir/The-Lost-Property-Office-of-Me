import type {
  ComplaintRecord,
  GameMeta,
  InspectionRecord,
  MediaBlobRecord,
  MissionRecord,
  ShelfEntry,
} from '../data/types';
import { getTodayLocalDate } from '../utils/unlockLogic';

const DB_PREFIX = 'lost_property_office_of_me_db';
const DB_VERSION = 1;

export const STORES = {
  GAME_META: 'gameMeta',
  ENTRIES: 'entries',
  MISSIONS: 'missions',
  COMPLAINTS: 'complaints',
  INSPECTIONS: 'inspections',
  MEDIA_BLOBS: 'mediaBlobs',
} as const;

export interface FullGameSnapshot {
  meta: GameMeta;
  entries: ShelfEntry[];
  missions: MissionRecord[];
  complaints: ComplaintRecord[];
  inspections: InspectionRecord[];
}

function getDbName(userId?: string): string {
  return userId ? `${DB_PREFIX}_${userId}` : DB_PREFIX;
}

function createDefaultMeta(): GameMeta {
  return {
    id: 'singleton',
    startedDate: getTodayLocalDate(),
    lastCompletedNight: 0,
    lastCompletedDate: null,
    hasSeenIntro: false,
    clerkName: 'Night Clerk',
    compassWords: null,
    devModeUnlocked: false,
    devSimulatedDayOffset: 0,
    devUnlockAll: false,
    reducedMotionOverride: null,
    bonusShiftsCompleted: 0,
    adminGrantedUpToNight: null,
    adminOpenShiftNight: null,
    adminEarlyShiftNote: null,
  };
}

function openDatabase(userId?: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(getDbName(userId), DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.GAME_META)) {
        db.createObjectStore(STORES.GAME_META, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ENTRIES)) {
        db.createObjectStore(STORES.ENTRIES, { keyPath: 'nightNumber' });
      }
      if (!db.objectStoreNames.contains(STORES.MISSIONS)) {
        db.createObjectStore(STORES.MISSIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.COMPLAINTS)) {
        db.createObjectStore(STORES.COMPLAINTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.INSPECTIONS)) {
        db.createObjectStore(STORES.INSPECTIONS, { keyPath: 'nightNumber' });
      }
      if (!db.objectStoreNames.contains(STORES.MEDIA_BLOBS)) {
        db.createObjectStore(STORES.MEDIA_BLOBS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
  userId?: string
): Promise<T> {
  return openDatabase(userId).then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error(`IndexedDB error in ${storeName}`));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error(`Transaction failed in ${storeName}`));
        };
      })
  );
}

export async function loadGameSnapshot(userId?: string): Promise<FullGameSnapshot> {
  const [rawMeta, entries, missions, complaints, inspections] = await Promise.all([
    runTx<GameMeta | undefined>(STORES.GAME_META, 'readonly', (s) => s.get('singleton'), userId),
    runTx<ShelfEntry[]>(STORES.ENTRIES, 'readonly', (s) => s.getAll(), userId),
    runTx<MissionRecord[]>(STORES.MISSIONS, 'readonly', (s) => s.getAll(), userId),
    runTx<ComplaintRecord[]>(STORES.COMPLAINTS, 'readonly', (s) => s.getAll(), userId),
    runTx<InspectionRecord[]>(STORES.INSPECTIONS, 'readonly', (s) => s.getAll(), userId),
  ]);

  let meta = rawMeta;
  if (!meta) {
    meta = createDefaultMeta();
    await saveGameMeta(meta, userId);
  }

  return {
    meta,
    entries: entries.sort((a, b) => a.nightNumber - b.nightNumber),
    missions: missions.sort((a, b) => a.nightNumber - b.nightNumber),
    complaints: complaints.sort((a, b) => a.nightNumber - b.nightNumber),
    inspections: inspections.sort((a, b) => a.nightNumber - b.nightNumber),
  };
}

export async function replaceLocalSnapshot(
  snapshot: FullGameSnapshot,
  userId?: string
): Promise<void> {
  const db = await openDatabase(userId);
  await new Promise<void>((resolve, reject) => {
    const storeNames = [
      STORES.GAME_META,
      STORES.ENTRIES,
      STORES.MISSIONS,
      STORES.COMPLAINTS,
      STORES.INSPECTIONS,
    ];
    const tx = db.transaction(storeNames, 'readwrite');
    for (const name of storeNames) {
      tx.objectStore(name).clear();
    }
    tx.objectStore(STORES.GAME_META).put(snapshot.meta);
    for (const e of snapshot.entries) tx.objectStore(STORES.ENTRIES).put(e);
    for (const m of snapshot.missions) tx.objectStore(STORES.MISSIONS).put(m);
    for (const c of snapshot.complaints) tx.objectStore(STORES.COMPLAINTS).put(c);
    for (const i of snapshot.inspections) tx.objectStore(STORES.INSPECTIONS).put(i);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to sync snapshot into IndexedDB'));
    };
  });
}

export function saveGameMeta(meta: GameMeta, userId?: string): Promise<IDBValidKey> {
  return runTx(STORES.GAME_META, 'readwrite', (s) => s.put(meta), userId);
}

export function saveShelfEntry(entry: ShelfEntry, userId?: string): Promise<IDBValidKey> {
  return runTx(STORES.ENTRIES, 'readwrite', (s) => s.put(entry), userId);
}

export function saveMission(mission: MissionRecord, userId?: string): Promise<IDBValidKey> {
  return runTx(STORES.MISSIONS, 'readwrite', (s) => s.put(mission), userId);
}

export function saveComplaintRecord(
  record: ComplaintRecord,
  userId?: string
): Promise<IDBValidKey> {
  return runTx(STORES.COMPLAINTS, 'readwrite', (s) => s.put(record), userId);
}

export function saveInspectionRecord(
  record: InspectionRecord,
  userId?: string
): Promise<IDBValidKey> {
  return runTx(STORES.INSPECTIONS, 'readwrite', (s) => s.put(record), userId);
}

export function saveMediaBlob(
  record: MediaBlobRecord,
  userId?: string
): Promise<IDBValidKey> {
  return runTx(STORES.MEDIA_BLOBS, 'readwrite', (s) => s.put(record), userId);
}

export function getMediaBlob(
  id: string,
  userId?: string
): Promise<MediaBlobRecord | undefined> {
  return runTx(STORES.MEDIA_BLOBS, 'readonly', (s) => s.get(id), userId);
}

export function getAllMediaBlobs(userId?: string): Promise<MediaBlobRecord[]> {
  return runTx(STORES.MEDIA_BLOBS, 'readonly', (s) => s.getAll(), userId);
}

export function deleteMediaBlob(id: string, userId?: string): Promise<undefined> {
  return runTx(STORES.MEDIA_BLOBS, 'readwrite', (s) => s.delete(id), userId);
}

export async function clearAllGameData(userId?: string): Promise<FullGameSnapshot> {
  const db = await openDatabase(userId);
  await new Promise<void>((resolve, reject) => {
    const storeNames = Object.values(STORES);
    const tx = db.transaction(storeNames, 'readwrite');
    for (const name of storeNames) {
      tx.objectStore(name).clear();
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to clear IndexedDB stores'));
    };
  });

  const freshMeta = createDefaultMeta();
  await saveGameMeta(freshMeta, userId);
  return {
    meta: freshMeta,
    entries: [],
    missions: [],
    complaints: [],
    inspections: [],
  };
}
