import type {
  CommandBus,
  EventBus,
  GeoFeature,
  ImportPreview,
  ImportUserOptions,
  LayerNode,
  SurveyEventMap,
} from "@survey/core";
import {
  DEFAULT_IMPORT_OPTIONS,
  MAP_FEATURE_SYNC_CAP,
  createAddLayerCommand,
  useFeatureStore,
  useImportStore,
  useProjectStore,
} from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import type { DatabaseManager } from "@survey/duckdb";
import { registerLayerRows, layerTableId } from "@survey/duckdb";
import type { CrsDetector } from "@survey/coords";
import { FileDetector } from "./file-detector.js";
import type { ImporterRegistry } from "./importer-registry.js";
import { LayerBuilder } from "./layer-builder.js";

export interface ImportManagerDeps {
  registry: ImporterRegistry;
  workers: WorkerManager;
  bus: EventBus<SurveyEventMap>;
  commands: CommandBus;
  databaseManager?: DatabaseManager;
  crsDetector?: CrsDetector;
}

const FULL_READ_MAX = 8 * 1024 * 1024;

const ERROR_MESSAGES: Record<string, string> = {
  EMPTY_FILE: "The file contains no valid features",
  CORRUPT_FILE: "The file could not be parsed",
  INVALID_JSON: "Invalid JSON structure",
  INVALID_XML: "Invalid XML structure",
  INVALID_GEOMETRY: "Invalid geometry found",
  INVALID_CRS: "Unsupported coordinate reference system",
  ENCODING_ERROR: "Could not decode file with selected encoding",
  MISSING_COORDINATES: "Missing or invalid coordinates in tabular data",
  MISSING_SHX: "Shapefile index (.shx) is missing",
  UNSUPPORTED_FORMAT: "This file format is not supported",
  FILE_TOO_LARGE: "File exceeds maximum size",
  CANCELLED: "Import was cancelled",
  UNKNOWN: "Import failed",
};

function mapErrorCode(e: unknown): { code: string; message: string } {
  const raw = e instanceof Error ? e.message : "Import failed";
  let code = "UNKNOWN";
  for (const key of Object.keys(ERROR_MESSAGES)) {
    if (raw.toUpperCase().includes(key) || raw.includes(key)) {
      code = key;
      break;
    }
  }
  if (raw.includes("Cancelled")) code = "CANCELLED";
  if (raw.includes("encoding")) code = "ENCODING_ERROR";
  if (raw.includes("Invalid")) code = "CORRUPT_FILE";
  return {
    code,
    message: ERROR_MESSAGES[code] ?? raw,
  };
}

async function readFileBuffer(file: File): Promise<ArrayBuffer> {
  if (file.size <= FULL_READ_MAX) return file.arrayBuffer();
  const chunkSize = 2 * 1024 * 1024;
  const parts: Uint8Array[] = [];
  let offset = 0;
  while (offset < file.size) {
    const slice = file.slice(offset, offset + chunkSize);
    parts.push(new Uint8Array(await slice.arrayBuffer()));
    offset += chunkSize;
  }
  const out = new Uint8Array(file.size);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out.buffer;
}

export class ImportManager {
  private detector = new FileDetector();
  private builder = new LayerBuilder();
  private pendingFiles = new Map<string, File>();

  constructor(private deps: ImportManagerDeps) {}

  async enqueueFiles(files: FileList | File[]): Promise<void> {
    const list = [...files];
    for (const file of list) {
      const importer = this.detector.detect(file, this.deps.registry);
      if (!importer?.supported || !importer.workerUrl) {
        this.deps.bus.publish("import.failed", {
          jobId: crypto.randomUUID(),
          code: "UNSUPPORTED_FORMAT",
          message: file.name,
        });
        continue;
      }

      const jobId = crypto.randomUUID();
      this.pendingFiles.set(jobId, file);
      this.deps.bus.publish("import.started", {
        jobId,
        fileName: file.name,
        formatId: importer.id,
      });

      const buffer = await readFileBuffer(file);
      const options: ImportUserOptions = { ...DEFAULT_IMPORT_OPTIONS };

      try {
        const response = await this.deps.workers.postImport(importer.id, {
          kind: "preview",
          jobId,
          formatId: importer.id,
          fileName: file.name,
          buffer,
          options,
        });

        if (response.kind !== "preview-result") {
          this.deps.bus.publish("import.failed", {
            jobId,
            code: "UNKNOWN",
            message: `Unexpected worker response for ${file.name}`,
          });
          continue;
        }

        const preview: ImportPreview = {
          jobId,
          fileName: file.name,
          fileSize: file.size,
          formatId: importer.id,
          userOptions: options,
          ...response.payload.preview,
        };

        if (this.deps.crsDetector) {
          if (preview.crs?.wkt) {
            preview.crsDetection = await this.deps.crsDetector.detectFromPrj(
              preview.crs.wkt,
            );
          } else if (preview.formatId === "shapefile") {
            preview.crsDetection = await this.deps.crsDetector.detectFromFile({
              formatId: "shapefile",
              fileName: preview.fileName,
            });
          } else if (preview.bounds) {
            const coords = sampleCoordsFromFeatures(preview.sampleFeatures ?? []);
            preview.crsDetection = await this.deps.crsDetector.detectFromBounds(
              preview.bounds,
              coords,
            );
          }
        }

        useImportStore.getState().setActivePreview(preview);
        this.deps.bus.publish("import.previewReady", { jobId });
      } catch (e) {
        const err = mapErrorCode(e);
        this.deps.bus.publish("import.failed", {
          jobId,
          code: err.code,
          message: err.message,
        });
      }
    }
  }

  async confirmImport(preview: ImportPreview): Promise<string | null> {
    const file = this.pendingFiles.get(preview.jobId);
    const importer = this.deps.registry.get(preview.formatId);
    if (!file || !importer?.workerUrl) return null;

    const buffer = await readFileBuffer(file);
    try {
      const response = await this.deps.workers.postImport(preview.formatId, {
        kind: "parse",
        jobId: preview.jobId,
        formatId: preview.formatId,
        fileName: preview.fileName,
        buffer,
        options: preview.userOptions,
      });

      if (response.kind !== "parse-result") return null;

      const features = response.features as GeoFeature[];
      const order = useProjectStore.getState().layers.length;
      const { layer } =
        preview.formatId === "csv" || preview.formatId === "excel"
          ? this.builder.fromTabular(features, {
              fileName: preview.fileName,
              formatId: preview.formatId,
              jobId: preview.jobId,
              layerIndex: order,
              order,
            })
          : this.builder.fromGeoJSON(features, {
              fileName: preview.fileName,
              formatId: preview.formatId,
              jobId: preview.jobId,
              layerIndex: order,
              order,
            });

      useFeatureStore.getState().setLayerData(layer.id, features);
      await this.deps.commands.execute(createAddLayerCommand(layer));

      await this.applyCrsAfterImport(layer, preview, features);

      const tableId = layerTableId(layer.id);
      if (this.deps.databaseManager) {
        await registerLayerRows(
          this.deps.databaseManager,
          tableId,
          layer.id,
          preview.formatId,
          features,
        );
        layer.metadata = {
          ...layer.metadata,
          duckdbTableId: tableId,
        };
        useProjectStore.getState().updateLayer(layer.id, {
          metadata: layer.metadata,
        });
      }

      const totalFeatures = features.length;
      const mapDisplayCapped = totalFeatures > MAP_FEATURE_SYNC_CAP;
      if (mapDisplayCapped) {
        layer.metadata = {
          ...layer.metadata,
          mapDisplayCapped: true,
          mapDisplayCount: MAP_FEATURE_SYNC_CAP,
        };
      }

      this.deps.bus.publish("import.completed", {
        jobId: preview.jobId,
        layerId: layer.id,
        mapDisplayCapped,
        totalFeatures,
      });

      if (preview.userOptions.fitBoundsOnImport && preview.bounds) {
        this.deps.bus.publish("layer.updated", {
          layerId: layer.id,
          patch: { metadata: layer.metadata },
        });
      }

      useImportStore.getState().setActivePreview(null);
      this.pendingFiles.delete(preview.jobId);
      return layer.id;
    } catch (e) {
      const err = mapErrorCode(e);
      this.deps.bus.publish("import.failed", {
        jobId: preview.jobId,
        code: err.code,
        message: err.message,
      });
      return null;
    }
  }

  async refreshPreview(preview: ImportPreview): Promise<void> {
    const file = this.pendingFiles.get(preview.jobId);
    if (!file) return;
    useImportStore.getState().setPreviewRefreshing(true);
    const buffer = await readFileBuffer(file);
    try {
      const response = await this.deps.workers.postImport(preview.formatId, {
        kind: "preview",
        jobId: preview.jobId,
        formatId: preview.formatId,
        fileName: preview.fileName,
        buffer,
        options: preview.userOptions,
      });
      if (response.kind !== "preview-result") return;
      const updated: ImportPreview = {
        ...preview,
        ...response.payload.preview,
        userOptions: preview.userOptions,
      };
      useImportStore.getState().setActivePreview(updated);
    } catch {
      /* keep current preview */
    } finally {
      useImportStore.getState().setPreviewRefreshing(false);
    }
  }

  cancelJob(jobId: string, formatId: string): void {
    this.deps.workers.cancelImport(jobId, formatId);
    this.pendingFiles.delete(jobId);
    useImportStore.getState().setActivePreview(null);
    this.deps.bus.publish("import.cancelled", { jobId });
  }

  async retryJob(preview: ImportPreview): Promise<void> {
    const file = this.pendingFiles.get(preview.jobId);
    if (!file) return;
    await this.enqueueFiles([file]);
  }

  private async applyCrsAfterImport(
    layer: LayerNode,
    preview: ImportPreview,
    features: GeoFeature[],
  ): Promise<void> {
    if (!this.deps.crsDetector) return;

    let detection = preview.crsDetection;
    if (!detection && preview.bounds) {
      detection = await this.deps.crsDetector.detectFromBounds(
        preview.bounds,
        sampleCoordsFromFeatures(features),
      );
    }
    if (!detection) return;

    const baseMeta = { ...layer.metadata };

    if (detection.requiresWizard) {
      useProjectStore.getState().updateLayer(layer.id, {
        metadata: {
          ...baseMeta,
          crsPendingWizard: true,
          crsDetection: detection,
        },
      });
      this.deps.crsDetector.publishWizardOpened(layer.id);
      return;
    }

    if (detection.projectionId) {
      useProjectStore.getState().updateLayer(layer.id, {
        metadata: {
          ...baseMeta,
          crsPendingWizard: false,
          crsAssignment: {
            projectionId: detection.projectionId,
            source: "auto",
            confidence: detection.confidence,
            assignedAt: Date.now(),
          },
        },
      });
      this.deps.crsDetector.publishAssigned(layer.id, {
        projectionId: detection.projectionId,
        source: "auto",
        confidence: detection.confidence,
        assignedAt: Date.now(),
      });
    }
  }
}

function sampleCoordsFromFeatures(
  features: GeoFeature[],
): [number, number][] {
  const out: [number, number][] = [];
  for (const f of features) {
    if (f.geometry?.type === "Point") {
      const [x, y] = f.geometry.coordinates;
      out.push([x, y]);
    }
  }
  return out;
}
