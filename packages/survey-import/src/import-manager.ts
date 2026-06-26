import type {
  CommandBus,
  EventBus,
  GeoFeature,
  ImportPreview,
  ImportUserOptions,
  SurveyEventMap,
} from "@survey/core";
import {
  DEFAULT_IMPORT_OPTIONS,
  createAddLayerCommand,
  useFeatureStore,
  useImportStore,
  useProjectStore,
} from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { FileDetector } from "./file-detector.js";
import type { ImporterRegistry } from "./importer-registry.js";
import { LayerBuilder } from "./layer-builder.js";

export interface ImportManagerDeps {
  registry: ImporterRegistry;
  workers: WorkerManager;
  bus: EventBus<SurveyEventMap>;
  commands: CommandBus;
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
      this.deps.bus.publish("import.completed", {
        jobId: preview.jobId,
        layerId: layer.id,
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
}
