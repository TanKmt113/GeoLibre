import type { EventBus, GeoFeature, SurveyEventMap } from "@survey/core";
import { SnapIndex, distanceM } from "./snap-index.js";
import type {
  SnapConfiguration,
  SnapContext,
  SnapGuide,
  SnapHit,
  SnapMode,
} from "./types.js";
import { DEFAULT_SNAP_CONFIG } from "./types.js";

export interface SnapLayerSnapshot {
  layerId: string;
  features: GeoFeature[];
  revision: number;
  editable?: boolean;
}

export class SnapEngine {
  private config: SnapConfiguration = { ...DEFAULT_SNAP_CONFIG };
  private indexes = new Map<string, { revision: number; index: SnapIndex; features: GeoFeature[] }>();

  constructor(private bus?: EventBus<SurveyEventMap>) {}

  configure(patch: Partial<SnapConfiguration>): void {
    this.config = { ...this.config, ...patch };
  }

  getConfiguration(): SnapConfiguration {
    return { ...this.config };
  }

  async rebuildIndex(layers: SnapLayerSnapshot[]): Promise<void> {
    const seen = new Set<string>();
    for (const layer of layers) {
      if (layer.editable === false) continue;
      seen.add(layer.layerId);
      const existing = this.indexes.get(layer.layerId);
      if (existing?.revision === layer.revision) continue;
      const index = new SnapIndex();
      index.build(layer.features);
      this.indexes.set(layer.layerId, {
        revision: layer.revision,
        index,
        features: layer.features,
      });
    }
    for (const id of this.indexes.keys()) {
      if (!seen.has(id)) this.indexes.delete(id);
    }
  }

  hitTest(cursor: GeoJSON.Position, context: SnapContext = { activeModes: [] }): SnapHit | null {
    if (!this.config.enabled) return null;
    const modes = context.activeModes.length ? context.activeModes : this.config.modes;
    const toleranceM = this.config.toleranceM;
    const cursor2: [number, number] = [cursor[0]!, cursor[1]!];
    const exclude = context.excludeFeatureIds ?? [];

    let best: SnapHit | null = null;

    for (const { index, features } of this.indexes.values()) {
      const hits = index.query(cursor2, toleranceM, modes, exclude);
      for (const h of hits) {
        const d = distanceM(cursor2, h.position, cursor2[1]);
        if (!best || d < best.distanceM) {
          best = {
            mode: h.mode,
            position: h.position,
            featureId: h.featureId,
            vertexIndex: h.vertexIndex,
            distanceM: d,
          };
        }
      }

      if (modes.includes("edge")) {
        const edge = index.closestEdge(cursor2, features, toleranceM, exclude);
        if (edge) {
          const d = distanceM(cursor2, edge.position, cursor2[1]);
          if (!best || d < best.distanceM) {
            best = {
              mode: "edge",
              position: edge.position,
              featureId: edge.featureId,
              distanceM: d,
            };
          }
        }
      }
    }

    if (modes.includes("grid") && this.config.gridSpacingM) {
      const gridHit = snapToGrid(cursor2, this.config.gridSpacingM, toleranceM, cursor2[1]);
      if (gridHit && (!best || gridHit.distanceM < best.distanceM)) best = gridHit;
    }

    if (modes.includes("angle") && context.basePoint && this.config.angleIncrement) {
      const angleHit = snapToAngle(
        cursor2,
        context.basePoint as [number, number],
        this.config.angleIncrement,
        toleranceM,
        cursor2[1],
      );
      if (angleHit && (!best || angleHit.distanceM < best.distanceM)) best = angleHit;
    }

    if (best) {
      this.bus?.publish("snap.acquired", { mode: best.mode, position: best.position });
    }
    return best;
  }

  getGuides(cursor: GeoJSON.Position, hit: SnapHit | null): SnapGuide[] {
    if (!this.config.showGuides) return [];
    const guides: SnapGuide[] = [];
    if (hit) {
      guides.push({
        type: "point",
        geometry: { type: "Point", coordinates: hit.position },
        label: hit.mode,
      });
    }
    return guides;
  }
}

function snapToGrid(
  cursor: [number, number],
  spacingM: number,
  toleranceM: number,
  lat: number,
): SnapHit | null {
  const scaleX = 111_320 * Math.cos((lat * Math.PI) / 180);
  const ex = cursor[0] * scaleX;
  const ny = cursor[1] * 111_320;
  const sx = Math.round(ex / spacingM) * spacingM;
  const sy = Math.round(ny / spacingM) * spacingM;
  const position: [number, number] = [sx / scaleX, sy / 111_320];
  const d = distanceM(cursor, position, lat);
  if (d > toleranceM) return null;
  return { mode: "grid", position, distanceM: d };
}

function snapToAngle(
  cursor: [number, number],
  base: [number, number],
  incrementDeg: number,
  toleranceM: number,
  lat: number,
): SnapHit | null {
  const dx = cursor[0] - base[0];
  const dy = cursor[1] - base[1];
  const bearing = (Math.atan2(dx, dy) * 180) / Math.PI;
  const snapped = Math.round(bearing / incrementDeg) * incrementDeg;
  const rad = (snapped * Math.PI) / 180;
  const dist = Math.hypot(dx, dy);
  const position: [number, number] = [
    base[0] + Math.sin(rad) * dist,
    base[1] + Math.cos(rad) * dist,
  ];
  const d = distanceM(cursor, position, lat);
  if (d > toleranceM) return null;
  return { mode: "angle", position, distanceM: d };
}

export type { SnapMode };
