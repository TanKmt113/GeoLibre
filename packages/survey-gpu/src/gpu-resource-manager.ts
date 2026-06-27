export interface GpuResourceHandle {
  id: string;
  kind: "buffer" | "texture";
  sizeBytes: number;
  owner: string;
  lastUsed: number;
}

export interface GpuStats {
  bufferBytes: number;
  textureBytes: number;
  handleCount: number;
  totalBytes: number;
  budgetBytes: number;
  pressureRatio: number;
}

export class GpuResourceManager {
  private handles = new Map<string, GpuResourceHandle>();
  private readonly budgetBytes: number;

  constructor(budgetBytes = 512 * 1024 * 1024) {
    this.budgetBytes = budgetBytes;
  }

  allocateBuffer(sizeBytes: number, owner: string): GpuResourceHandle {
    this.evictUnderPressure(sizeBytes);
    const handle: GpuResourceHandle = {
      id: crypto.randomUUID(),
      kind: "buffer",
      sizeBytes,
      owner,
      lastUsed: Date.now(),
    };
    this.handles.set(handle.id, handle);
    return handle;
  }

  allocateTexture(sizeBytes: number, owner: string): GpuResourceHandle {
    this.evictUnderPressure(sizeBytes);
    const handle: GpuResourceHandle = {
      id: crypto.randomUUID(),
      kind: "texture",
      sizeBytes,
      owner,
      lastUsed: Date.now(),
    };
    this.handles.set(handle.id, handle);
    return handle;
  }

  touch(handleId: string): void {
    const handle = this.handles.get(handleId);
    if (handle) handle.lastUsed = Date.now();
  }

  release(handleId: string): void {
    this.handles.delete(handleId);
  }

  evict(targetBytes: number): number {
    let total = this.totalBytes();
    if (total <= targetBytes) return 0;
    const sorted = [...this.handles.entries()].sort((a, b) => a[1].lastUsed - b[1].lastUsed);
    let freed = 0;
    for (const [id, h] of sorted) {
      if (total <= targetBytes) break;
      this.handles.delete(id);
      total -= h.sizeBytes;
      freed += h.sizeBytes;
    }
    return freed;
  }

  /** Evict LRU handles when over budget or before a large allocation. */
  evictUnderPressure(incomingBytes = 0): number {
    const target = Math.max(0, this.budgetBytes - incomingBytes);
    return this.evict(target);
  }

  getStats(): GpuStats {
    let bufferBytes = 0;
    let textureBytes = 0;
    for (const h of this.handles.values()) {
      if (h.kind === "buffer") bufferBytes += h.sizeBytes;
      else textureBytes += h.sizeBytes;
    }
    const totalBytes = bufferBytes + textureBytes;
    return {
      bufferBytes,
      textureBytes,
      handleCount: this.handles.size,
      totalBytes,
      budgetBytes: this.budgetBytes,
      pressureRatio: this.budgetBytes > 0 ? totalBytes / this.budgetBytes : 0,
    };
  }

  listHandles(): GpuResourceHandle[] {
    return [...this.handles.values()].sort((a, b) => b.lastUsed - a.lastUsed);
  }

  private totalBytes(): number {
    return [...this.handles.values()].reduce((s, h) => s + h.sizeBytes, 0);
  }
}
