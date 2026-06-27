export interface CacheEntry<T = unknown> {
  key: string;
  value: T;
  sizeBytes: number;
  lastAccess: number;
}

export const CACHE_PACKAGE_VERSION = "0.1.0";
