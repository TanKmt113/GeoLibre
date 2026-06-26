import type { BBox, EventBus, SurveyEventMap } from "@survey/core";
import type { CrsAssignment } from "@survey/core";
import type { ProjectionRegistry } from "./projection-registry.js";
import type { CrsDetectionResult } from "./types.js";

export interface FileCrsMeta {
  formatId: string;
  crsField?: unknown;
  prjText?: string;
  fileName?: string;
}

const WIZARD_THRESHOLD = 0.8;

function result(
  partial: Partial<CrsDetectionResult> & {
    projectionId: string | null;
    confidence: number;
    method: CrsDetectionResult["method"];
  },
  registry: ProjectionRegistry,
): CrsDetectionResult {
  const candidates = (partial.candidates ?? []).map((c) => ({
    ...c,
    label: registry.get(c.projectionId)?.label ?? c.projectionId,
  }));
  const top = partial.projectionId
    ? registry.get(partial.projectionId)
    : undefined;
  const confidence = partial.confidence;
  return {
    projectionId: partial.projectionId,
    label: top?.label ?? partial.label ?? "Unknown",
    confidence,
    method: partial.method,
    requiresWizard: confidence < WIZARD_THRESHOLD,
    candidates,
  };
}

/** CRS detection heuristics per contract crs-detection.md. */
export class CrsDetector {
  constructor(
    private registry: ProjectionRegistry,
    private bus?: EventBus<SurveyEventMap>,
  ) {}

  async detectFromPrj(wkt: string): Promise<CrsDetectionResult> {
    const trimmed = wkt.trim();
    if (!trimmed) {
      return result(
        { projectionId: null, confidence: 0, method: "unknown", candidates: [] },
        this.registry,
      );
    }

    const match = this.registry.lookupFromWkt(trimmed);
    if (match) {
      return result(
        {
          projectionId: match.id,
          confidence: 0.95,
          method: "prj",
          candidates: [{ projectionId: match.id, confidence: 0.95 }],
        },
        this.registry,
      );
    }

    const epsgMatch = /EPSG["']?\s*,?\s*(\d+)/i.exec(trimmed);
    if (epsgMatch) {
      const epsg = Number(epsgMatch[1]);
      const byEpsg = this.registry.lookupFromEpsg(epsg);
      if (byEpsg) {
        return result(
          {
            projectionId: byEpsg.id,
            confidence: 0.92,
            method: "prj",
            candidates: [{ projectionId: byEpsg.id, confidence: 0.92 }],
          },
          this.registry,
        );
      }
    }

    return result(
      {
        projectionId: null,
        confidence: 0.3,
        method: "prj",
        candidates: this.defaultCandidates(0.3),
      },
      this.registry,
    );
  }

  async detectFromFile(meta: FileCrsMeta): Promise<CrsDetectionResult> {
    if (meta.prjText) return this.detectFromPrj(meta.prjText);

    if (meta.crsField && typeof meta.crsField === "object") {
      const crs = meta.crsField as { properties?: { name?: string } };
      const name = crs.properties?.name ?? "";
      const epsgMatch = /EPSG::(\d+)/.exec(name) || /EPSG:(\d+)/.exec(name);
      if (epsgMatch) {
        const def = this.registry.lookupFromEpsg(Number(epsgMatch[1]));
        if (def) {
          return result(
            {
              projectionId: def.id,
              confidence: 0.88,
              method: "metadata",
              candidates: [{ projectionId: def.id, confidence: 0.88 }],
            },
            this.registry,
          );
        }
      }
    }

    return result(
      {
        projectionId: null,
        confidence: 0,
        method: "unknown",
        candidates: this.defaultCandidates(0.4),
      },
      this.registry,
    );
  }

  async detectFromBounds(
    bounds: BBox,
    sampleCoords: [number, number][],
  ): Promise<CrsDetectionResult> {
    const coords =
      sampleCoords.length > 0
        ? sampleCoords
        : [
            [bounds[0], bounds[1]],
            [bounds[2], bounds[3]],
          ] as [number, number][];

    const geo = coords.filter(
      ([x, y]) => x >= -180 && x <= 180 && y >= -90 && y <= 90,
    );
    const grid = coords.filter(
      ([x, y]) => x > 1000 && y > 1000,
    );

    if (geo.length > 0) {
      const inVietnam = geo.every(
        ([lon, lat]) => lon >= 102 && lon <= 110 && lat >= 8 && lat <= 24,
      );
      if (inVietnam) {
        return result(
          {
            projectionId: "wgs84",
            confidence: 0.9,
            method: "bounds",
            candidates: [
              { projectionId: "wgs84", confidence: 0.9 },
              { projectionId: "vn2000-ha-noi-3", confidence: 0.35 },
            ],
          },
          this.registry,
        );
      }
    }

    if (grid.length > 0) {
      const vnLike = grid.every(
        ([x, y]) => x >= 100_000 && x <= 900_000 && y >= 1_000_000 && y <= 3_000_000,
      );
      if (vnLike) {
        const hn = this.registry.get("vn2000-ha-noi-3");
        const candidates = [
          { projectionId: "vn2000-ha-noi-3", confidence: 0.55 },
          { projectionId: "wgs84", confidence: 0.2 },
        ];
        return result(
          {
            projectionId: hn ? "vn2000-ha-noi-3" : null,
            confidence: 0.55,
            method: "bounds",
            candidates,
          },
          this.registry,
        );
      }
    }

    return result(
      {
        projectionId: "wgs84",
        confidence: 0.5,
        method: "bounds",
        candidates: this.defaultCandidates(0.5),
      },
      this.registry,
    );
  }

  publishWizardOpened(layerId: string): void {
    this.bus?.publish("crs.wizardOpened", { layerId });
  }

  publishAssigned(layerId: string, assignment: CrsAssignment): void {
    this.bus?.publish("crs.assigned", {
      layerId,
      projectionId: assignment.projectionId,
    });
  }

  private defaultCandidates(
    baseConfidence: number,
  ): CrsDetectionResult["candidates"] {
    return [
      { projectionId: "wgs84", confidence: baseConfidence },
      { projectionId: "vn2000-ha-noi-3", confidence: baseConfidence * 0.7 },
      { projectionId: "utm-48n", confidence: baseConfidence * 0.5 },
    ];
  }
}
