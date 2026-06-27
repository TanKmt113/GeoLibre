import { IndexedDbStore } from "./indexeddb-store.js";

export interface CacheEntryMeta {
  resourceType: "tile" | "raster" | "pointcloud" | "geometry" | "dem";
  sizeBytes: number;
  tier: "memory" | "disk";
}

export interface CacheStats {
  memoryBytes: number;
  diskBytes: number;
  entryCount: number;
  diskEntryCount: number;
}

export class CacheManager {
  private memory = new Map<string, { data: ArrayBuffer; meta: CacheEntryMeta; lastAccess: number }>();
  private maxMemoryBytes: number;
  private disk: IndexedDbStore | null;

  constructor(maxMemoryBytes = 256 * 1024 * 1024, enableDiskTier = true) {
    this.maxMemoryBytes = maxMemoryBytes;
    this.disk = enableDiskTier && typeof indexedDB !== "undefined" ? new IndexedDbStore() : null;
  }

  async get(key: string): Promise<ArrayBuffer | null> {
    const entry = this.memory.get(key);
    if (entry) {
      entry.lastAccess = Date.now();
      return entry.data;
    }
    if (!this.disk) return null;
    const diskData = await this.disk.get(key);
    if (!diskData) return null;
    await this.put(key, diskData, {
      resourceType: "tile",
      sizeBytes: diskData.byteLength,
      tier: "memory",
    });
    return diskData;
  }

  async put(key: string, data: ArrayBuffer, meta: CacheEntryMeta): Promise<void> {
    this.memory.set(key, { data, meta: { ...meta, tier: "memory" }, lastAccess: Date.now() });
    await this.evict(this.maxMemoryBytes);
  }

  async evict(targetMaxBytes: number): Promise<number> {
    let total = [...this.memory.values()].reduce((s, e) => s + e.meta.sizeBytes, 0);
    if (total <= targetMaxBytes) return 0;
    const sorted = [...this.memory.entries()].sort((a, b) => a[1].lastAccess - b[1].lastAccess);
    let freed = 0;
    for (const [key, entry] of sorted) {
      if (total <= targetMaxBytes) break;
      if (this.disk) {
        await this.disk.put(key, entry.data, {
          resourceType: entry.meta.resourceType,
          sizeBytes: entry.meta.sizeBytes,
        });
      }
      this.memory.delete(key);
      total -= entry.meta.sizeBytes;
      freed += entry.meta.sizeBytes;
    }
    return freed;
  }

  async getStats(): Promise<CacheStats> {
    const memoryBytes = [...this.memory.values()].reduce((s, e) => s + e.meta.sizeBytes, 0);
    const diskStats = this.disk ? await this.disk.getStats() : { entryCount: 0, totalBytes: 0 };
    return {
      memoryBytes,
      diskBytes: diskStats.totalBytes,
      entryCount: this.memory.size,
      diskEntryCount: diskStats.entryCount,
    };
  }

  /** Convenience for raster tile pyramid (US2). */
  async getRasterTile(key: string): Promise<ArrayBuffer | null> {
    return this.get(key);
  }

  async putRasterTile(key: string, data: ArrayBuffer): Promise<void> {
    await this.put(key, data, {
      resourceType: "raster",
      sizeBytes: data.byteLength,
      tier: "memory",
    });
  }
}
