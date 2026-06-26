import type {
  CadImportResult,
  CadLayerMetadata,
  DxfImportOptions,
  ImportedCadLayer,
} from "./types.js";
import type {
  CommandBus,
  EventBus,
  GeoFeature,
  LayerNode,
  SurveyEventMap,
} from "@survey/core";
import {
  MAP_FEATURE_SYNC_CAP,
  createAddLayerCommand,
  useFeatureStore,
  useProjectStore,
} from "@survey/core";
import type { DatabaseManager } from "@survey/duckdb";
import { layerTableId, registerLayerRows } from "@survey/duckdb";
import type { CrsDetector } from "@survey/coords";
import type { Proj4Transformer } from "@survey/coords";
import type { WorkerManager } from "@survey/workers";
import { detectGeometryType } from "./geo/geometry-detect.js";
import { calculateBounds } from "./geo/bounds.js";
import { buildCadStyle } from "./styles/cad-style.js";
import {
  isProjectedGridCoords,
  reprojectFeatures,
  sampleCoordsFromFeatures,
} from "./geo/reproject-features.js";

export interface CadImportEngineDeps {
  workers: WorkerManager;
  bus: EventBus<SurveyEventMap>;
  commands: CommandBus;
  databaseManager?: DatabaseManager;
  crsDetector?: CrsDetector;
  transformer?: Proj4Transformer;
}

export interface CadImportFileOptions extends DxfImportOptions {
  fileName: string;
}

export class CadImportEngine {
  constructor(private deps: CadImportEngineDeps) {}

  async importDxf(
    buffer: ArrayBuffer,
    options: CadImportFileOptions,
  ): Promise<CadImportResult> {
    const jobId = crypto.randomUUID();
    this.deps.bus.publish("cad.import.started", {
      jobId,
      filename: options.fileName,
    });

    const unsub = this.deps.bus.subscribe("worker.progress", (payload) => {
      if (payload.jobId !== jobId) return;
      this.deps.bus.publish("cad.import.progress", {
        jobId,
        percent: payload.percent,
      });
    });

    let result: CadImportResult;
    try {
      result = (await this.deps.workers.postProcessing("cad", {
        kind: "cad-import-dxf",
        jobId,
        buffer,
        options: {
          expandBlocks: options.expandBlocks ?? true,
          encoding: options.encoding ?? "auto",
        },
      })) as CadImportResult;
    } finally {
      unsub();
    }

    await this.applyImportResult(options.fileName, jobId, result);

    this.deps.bus.publish("cad.import.completed", {
      jobId,
      layerCount: result.layers.length,
      entityCount: result.metadata.entityCount,
    });

    return result;
  }

  async probeDxf(buffer: ArrayBuffer): Promise<{
    version: string;
    unit: string;
    layerCount: number;
    entityCount: number;
  }> {
    const result = (await this.deps.workers.postProcessing("cad", {
      kind: "cad-probe-dxf",
      jobId: crypto.randomUUID(),
      buffer,
    })) as {
      version: string;
      unit: string;
      layerCount: number;
      entityCount: number;
    };
    return result;
  }

  private async applyImportResult(
    fileName: string,
    jobId: string,
    result: CadImportResult,
  ): Promise<void> {
    const { features: displayFeatures, sourceCrs } =
      await this.prepareDisplayFeatures(result.features, result.metadata.unit);

    const byLayer = groupFeaturesByCadLayer(displayFeatures);
    const baseOrder = useProjectStore.getState().layers.length;

    let index = 0;
    for (const [cadLayerName, features] of byLayer) {
      const cadStyle = result.layers.find((l) => l.name === cadLayerName);
      const layer = buildCadLayer({
        fileName,
        jobId,
        cadLayerName,
        features,
        cadStyle,
        order: baseOrder + index,
        sourceCrs,
      });
      index += 1;

      const tagged = features.map((f) => ({ ...f, layerId: layer.id }));
      const display =
        tagged.length > MAP_FEATURE_SYNC_CAP
          ? tagged.slice(0, MAP_FEATURE_SYNC_CAP)
          : tagged;

      useFeatureStore.getState().setLayerData(layer.id, display);
      await this.deps.commands.execute(createAddLayerCommand(layer));

      if (this.deps.databaseManager) {
        const tableId = layerTableId(layer.id);
        await registerLayerRows(
          this.deps.databaseManager,
          tableId,
          layer.id,
          "dxf",
          tagged,
        );
        useProjectStore.getState().updateLayer(layer.id, {
          metadata: {
            ...layer.metadata,
            duckdbTableId: tableId,
          },
        });
      }
    }

    const bounds = calculateBounds(displayFeatures);
    if (bounds) {
      this.deps.bus.publish("map.fitBounds", { bounds });
    }
  }

  /** Reproject VN-2000 / metric grid DXF to WGS84 for MapLibre display. */
  private async prepareDisplayFeatures(
    features: GeoFeature[],
    unit: string,
  ): Promise<{ features: GeoFeature[]; sourceCrs?: string }> {
    const samples = sampleCoordsFromFeatures(features);
    if (!isProjectedGridCoords(samples)) {
      return { features };
    }

    if (!this.deps.crsDetector || !this.deps.transformer) {
      throw new Error(
        "DXF uses projected coordinates; coordinate engine is not configured",
      );
    }

    const bounds = calculateBounds(features) ?? [0, 0, 0, 0];
    const detection = await this.deps.crsDetector.detectFromBounds(
      bounds,
      samples,
    );

    let sourceCrs =
      detection.projectionId ??
      detection.candidates?.[0]?.projectionId ??
      (unit === "metric" ? "vn2000-ha-noi-3" : null);

    if (!sourceCrs || sourceCrs === "wgs84") {
      sourceCrs = "vn2000-ha-noi-3";
    }

    const reprojected = reprojectFeatures(
      features,
      this.deps.transformer,
      sourceCrs,
      "wgs84",
    );

    return { features: reprojected, sourceCrs };
  }
}

function groupFeaturesByCadLayer(
  features: GeoFeature[],
): Map<string, GeoFeature[]> {
  const map = new Map<string, GeoFeature[]>();
  for (const f of features) {
    const name = String(f.properties?.cadLayer ?? "0");
    const list = map.get(name) ?? [];
    list.push(f);
    map.set(name, list);
  }
  return map;
}

function buildCadLayer(input: {
  fileName: string;
  jobId: string;
  cadLayerName: string;
  features: GeoFeature[];
  cadStyle?: ImportedCadLayer;
  order: number;
  sourceCrs?: string;
}): LayerNode {
  const layerId = crypto.randomUUID();
  const bounds = calculateBounds(input.features) ?? [0, 0, 0, 0];
  const geometryType = detectGeometryType(input.features);
  const cadMetadata: CadLayerMetadata = {
    cadLayerName: input.cadLayerName,
    color: input.cadStyle?.color,
    linetype: input.cadStyle?.linetype,
    frozen: input.cadStyle?.frozen ?? false,
    locked: input.cadStyle?.locked ?? false,
    plot: true,
    sourceDrawingId: input.jobId,
  };

  return {
    id: layerId,
    type: "vector",
    name: `${input.fileName.replace(/\.[^.]+$/, "")} — ${input.cadLayerName}`,
    visible: !cadMetadata.frozen,
    opacity: 1,
    parentId: null,
    order: input.order,
    metadata: {
      source: {
        fileName: input.fileName,
        formatId: "dxf",
        importedAt: new Date().toISOString(),
        importJobId: input.jobId,
      },
      stats: {
        featureCount: input.features.length,
        bounds,
        attributeFields: [{ name: "cadLayer", type: "string" }],
      },
      geometryType,
      cadMetadata,
      style: buildCadStyle(geometryType, cadMetadata.color),
      ...(input.sourceCrs
        ? {
            crsAssignment: {
              projectionId: input.sourceCrs,
              source: "auto" as const,
              assignedAt: Date.now(),
            },
            nativeCrs: input.sourceCrs,
            displayCrs: "wgs84",
          }
        : {}),
    },
  };
}
