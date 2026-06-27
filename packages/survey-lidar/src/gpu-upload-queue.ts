import { GpuResourceManager } from "@survey/gpu";
import type { GpuResourceHandle } from "@survey/gpu";

export class GpuUploadQueue {
  private gpu = new GpuResourceManager();
  private queue: Array<{ handle: GpuResourceHandle; buffer: ArrayBuffer }> = [];

  enqueue(owner: string, buffer: ArrayBuffer): GpuResourceHandle {
    const handle = this.gpu.allocateBuffer(buffer.byteLength, owner);
    this.queue.push({ handle, buffer });
    return handle;
  }

  flush(): GpuResourceHandle[] {
    const handles = this.queue.map((q) => q.handle);
    this.queue = [];
    return handles;
  }

  release(handleId: string): void {
    this.gpu.release(handleId);
  }

  evict(targetBytes: number): number {
    return this.gpu.evict(targetBytes);
  }
}
