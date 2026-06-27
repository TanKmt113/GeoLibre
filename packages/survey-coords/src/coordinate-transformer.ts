import proj4 from "proj4";
import type { ProjectionRegistry } from "./projection-registry.js";

/** proj4js-backed coordinate transformer (Phase 3 default). */
export class Proj4Transformer {
  private registered = new Set<string>();

  constructor(private registry: ProjectionRegistry) {}

  private ensure(id: string): string {
    const def = this.registry.get(id);
    if (!def?.proj4) throw new Error(`Unknown projection: ${id}`);
    if (!this.registered.has(id)) {
      proj4.defs(id, def.proj4);
      this.registered.add(id);
    }
    return id;
  }

  /** Bound so `transformer.transform` can be passed as a callback without losing `this`. */
  transform = (
    coord: [number, number],
    from: string,
    to: string,
  ): [number, number] => {
    const fromKey = this.ensure(from);
    const toKey = this.ensure(to);
    const out = proj4(fromKey, toKey, coord);
    return [out[0], out[1]];
  };

  batchTransform = (
    coords: [number, number][],
    from: string,
    to: string,
  ): [number, number][] => {
    const fromKey = this.ensure(from);
    const toKey = this.ensure(to);
    return coords.map((c) => {
      const out = proj4(fromKey, toKey, c);
      return [out[0], out[1]] as [number, number];
    });
  };

  /** Register defs for worker-side proj4 (id → proj4 string). */
  registerDefs(defs: Record<string, string>): void {
    for (const [id, def] of Object.entries(defs)) {
      if (!this.registered.has(id)) {
        proj4.defs(id, def);
        this.registered.add(id);
      }
    }
  }
}
