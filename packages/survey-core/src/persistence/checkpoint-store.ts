const DB_NAME = "geolibre-survey-checkpoints";
const STORE_NAME = "checkpoints";
const PREFIX = "geolibre-survey:checkpoint:";

export interface CheckpointRecord {
  jobId: string;
  cursor: number;
  successCount: number;
  failureCount: number;
  failures: Array<{ id?: string; reason: string }>;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCheckpoint(
  record: CheckpointRecord,
): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record, `${PREFIX}${record.jobId}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadCheckpoint(
  jobId: string,
): Promise<CheckpointRecord | null> {
  const db = await openDb();
  const result = await new Promise<CheckpointRecord | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(`${PREFIX}${jobId}`);
    req.onsuccess = () => resolve((req.result as CheckpointRecord) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export async function deleteCheckpoint(jobId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(`${PREFIX}${jobId}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
