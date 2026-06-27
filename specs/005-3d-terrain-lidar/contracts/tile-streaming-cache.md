# Contract: Tile Engine, Streaming & Cache

**Packages**: `@survey/tiles`, `@survey/cache`

## TileScheduler

```typescript
interface TileScheduler {
  enqueue(request: TileRequest): void;
  setViewport(layerId: string, bounds: BBox, zoom: number): void;
  cancelLayer(layerId: string): void;
  setConcurrency(n: number): void;
  getQueueStats(): TileQueueStats;
}
```

## TileLoader

```typescript
interface TileLoader {
  load(key: TileKey, signal: AbortSignal): Promise<TilePayload>;
}
```

## CacheManager

```typescript
interface CacheManager {
  get(key: string): Promise<ArrayBuffer | null>;
  put(key: string, data: ArrayBuffer, meta: CacheEntryMeta): Promise<void>;
  evict(targetBytes: number): Promise<number>;
  getStats(): CacheStats;
}
```

## StreamingLoader (chunk protocol)

```typescript
interface StreamingLoader<T> {
  open(source: string): AsyncIterable<Chunk<T>>;
  abort(): void;
}
```

## FR mapping

FR-028–FR-030, SC-002, SC-009
