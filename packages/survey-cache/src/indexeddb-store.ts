const DB_NAME = "survey-cache";
const DB_VERSION = 1;
const STORE = "entries";

export interface DiskCacheEntry {
  key: string;
  data: ArrayBuffer;
  sizeBytes: number;
  resourceType: string;
  updatedAt: number;
}

export interface DiskCacheStats {
  entryCount: number;
  totalBytes: number;
}

/**
 * IndexedDB-backed disk tier for tile/raster/pyramid caches.
 */
export class IndexedDbStore {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
    });
    return this.dbPromise;
  }

  async get(key: string): Promise<ArrayBuffer | null> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const store = tx.objectStore(STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const row = req.result as DiskCacheEntry | undefined;
        resolve(row?.data ?? null);
      };
      req.onerror = () => reject(req.error ?? new Error("IndexedDB get failed"));
    });
  }

  async put(
    key: string,
    data: ArrayBuffer,
    meta: { resourceType: string; sizeBytes?: number },
  ): Promise<void> {
    const db = await this.openDb();
    const entry: DiskCacheEntry = {
      key,
      data,
      sizeBytes: meta.sizeBytes ?? data.byteLength,
      resourceType: meta.resourceType,
      updatedAt: Date.now(),
    };
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB put failed"));
    });
  }

  async delete(key: string): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB delete failed"));
    });
  }

  async getStats(): Promise<DiskCacheStats> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const store = tx.objectStore(STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result ?? []) as DiskCacheEntry[];
        resolve({
          entryCount: rows.length,
          totalBytes: rows.reduce((s, r) => s + r.sizeBytes, 0),
        });
      };
      req.onerror = () => reject(req.error ?? new Error("IndexedDB stats failed"));
    });
  }
}
