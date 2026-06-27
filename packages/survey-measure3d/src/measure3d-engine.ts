import type { createEventBus } from "@survey/core";
import type { DemGrid } from "@survey/terrain";
import type { Measurement3D, Measure3DTool, VolumeRequest } from "./types.js";
import {
  area3d,
  bearing3d,
  distance3d,
  heightDelta,
  pathDistance3d,
} from "./operations/basic.js";
import {
  computeVolumeOnDem,
  meanElevationInPolygon,
  type VolumeResult,
} from "./operations/volume.js";

export interface Measure3DEngineDeps {
  bus: ReturnType<typeof createEventBus>;
  getDemGrid?: (terrainSourceId: string) => DemGrid | null;
}

export class Measure3DEngine {
  private tool: Measure3DTool | null = null;
  private points: [number, number, number][] = [];

  constructor(private readonly deps: Measure3DEngineDeps) {}

  setActiveTool(tool: Measure3DTool | null): void {
    this.tool = tool;
    this.points = [];
  }

  getActiveTool(): Measure3DTool | null {
    return this.tool;
  }

  getPoints(): ReadonlyArray<[number, number, number]> {
    return this.points;
  }

  addPoint(lngLatZ: [number, number, number]): void {
    this.points.push(lngLatZ);
  }

  clearPoints(): void {
    this.points = [];
  }

  async compute(): Promise<Measurement3D | null> {
    if (!this.tool || this.points.length === 0) return null;

    let value = 0;
    let unit = "m";

    switch (this.tool) {
      case "distance":
        if (this.points.length < 2) return null;
        value = pathDistance3d(this.points);
        break;
      case "area":
        if (this.points.length < 3) return null;
        value = area3d(this.points);
        unit = "m²";
        break;
      case "height":
        if (this.points.length < 2) return null;
        value = heightDelta(this.points[0]!, this.points[1]!);
        break;
      case "bearing":
        if (this.points.length < 2) return null;
        value = bearing3d(this.points[0]!, this.points[1]!);
        unit = "°";
        break;
      case "volume":
        return null;
      default:
        return null;
    }

    const result: Measurement3D = {
      id: crypto.randomUUID(),
      tool: this.tool,
      positions: [...this.points],
      value,
      unit,
      createdAt: Date.now(),
    };

    this.deps.bus.publish("measure3d.completed", {
      id: result.id,
      type: result.tool,
    });

    return result;
  }

  computeBearing(): number | null {
    if (this.points.length < 2) return null;
    return bearing3d(this.points[0]!, this.points[1]!);
  }

  computeVolume(
    request: VolumeRequest,
    grid: DemGrid,
  ): VolumeResult & { id: string } {
    const base =
      request.baseElevationM ??
      meanElevationInPolygon(grid, request.polygon) ??
      0;
    const stats = computeVolumeOnDem(grid, request.polygon, base);
    const id = crypto.randomUUID();
    this.deps.bus.publish("measure3d.completed", { id, type: "volume" });
    return { ...stats, id };
  }

  distanceBetween(
    a: [number, number, number],
    b: [number, number, number],
  ): number {
    return distance3d(a, b);
  }
}

export function createMeasure3dStack(bus: ReturnType<typeof createEventBus>) {
  const engine = new Measure3DEngine({ bus });
  return { engine };
}
