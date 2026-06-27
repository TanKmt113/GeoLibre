import type { GeoFeature } from "../types/features.js";

const DB_NAME = "geolibre-survey-layer-features";
const STORE_NAME = "features";

function layerKey(projectId: string, layerId: string): string {
  return `${projectId}:${layerId}`;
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

/** Persist in-memory layer features for project reload. */
export async function saveProjectLayerFeatures(
  projectId: string,
  layers: Array<{ id: string; features: GeoFeature[] }>,
): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  const activeKeys = new Set(layers.map((l) => layerKey(projectId, l.id)));

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);

    for (const { id, features } of layers) {
      if (features.length === 0) {
        store.delete(layerKey(projectId, id));
      } else {
        store.put(features, layerKey(projectId, id));
      }
    }

    const listReq = store.getAllKeys();
    listReq.onsuccess = () => {
      for (const key of listReq.result) {
        const k = String(key);
        if (k.startsWith(`${projectId}:`) && !activeKeys.has(k)) {
          store.delete(k);
        }
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

/** Restore layer features after opening a saved project. */
export async function loadProjectLayerFeatures(
  projectId: string,
  layerIds: string[],
): Promise<Map<string, GeoFeature[]>> {
  const out = new Map<string, GeoFeature[]>();
  if (typeof indexedDB === "undefined") return out;

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    let pending = layerIds.length;

    if (pending === 0) {
      tx.oncomplete = () => resolve();
      return;
    }

    for (const layerId of layerIds) {
      const req = store.get(layerKey(projectId, layerId));
      req.onsuccess = () => {
        const features = req.result as GeoFeature[] | undefined;
        if (features?.length) out.set(layerId, features);
        pending -= 1;
        if (pending === 0) resolve();
      };
      req.onerror = () => reject(req.error);
    }

    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return out;
}

/** Remove all cached features for a project. */
export async function deleteProjectLayerFeatures(projectId: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const listReq = store.getAllKeys();
    listReq.onsuccess = () => {
      for (const key of listReq.result) {
        if (String(key).startsWith(`${projectId}:`)) {
          store.delete(key);
        }
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
