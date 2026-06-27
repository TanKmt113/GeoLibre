import type { DwgAdapter, DwgAdapterInfo } from "./adapter-contract.js";

/** Runtime registry for DWG import/export backends (app-level, not persisted). */
export class DwgAdapterRegistry {
  private adapters = new Map<string, DwgAdapter>();
  private defaultId: string | null = null;

  register(adapter: DwgAdapter, options?: { default?: boolean }): void {
    this.adapters.set(adapter.id, adapter);
    if (options?.default || this.defaultId === null) {
      this.defaultId = adapter.id;
    }
  }

  unregister(id: string): void {
    this.adapters.delete(id);
    if (this.defaultId === id) {
      this.defaultId = this.adapters.keys().next().value ?? null;
    }
  }

  list(): DwgAdapterInfo[] {
    return [...this.adapters.values()].map((adapter) => ({
      id: adapter.id,
      label: adapter.label,
      capabilities: adapter.capabilities,
      configured: adapter.capabilities.import || adapter.capabilities.export,
    }));
  }

  get(id: string): DwgAdapter | undefined {
    return this.adapters.get(id);
  }

  getDefault(): DwgAdapter | undefined {
    if (this.defaultId) {
      return this.adapters.get(this.defaultId);
    }
    return this.adapters.values().next().value;
  }

  setDefault(id: string): void {
    if (!this.adapters.has(id)) {
      throw new Error(`Unknown DWG adapter: ${id}`);
    }
    this.defaultId = id;
  }
}
