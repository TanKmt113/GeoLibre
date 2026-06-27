import type { EventBus, SurveyEventMap } from "@survey/core";
import { useProcessingStore } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { downloadExportBlob } from "./download.js";
import { getExportFormats } from "./formats.js";
import { runExport } from "./writers/index.js";
import type { ExportWizardState } from "./types.js";
import type { ExportWriterResult } from "./writers/types.js";
import { ExportDataUnavailableError } from "@survey/duckdb";

const WORKER_THRESHOLD = 1000;

export interface ExportEngineDeps {
  workers: WorkerManager;
  bus?: EventBus<SurveyEventMap>;
  queryRows: (sql: string) => Promise<Record<string, unknown>[]>;
  resolveTableId: (layerId: string) => string | undefined;
  ensureTable: (layerId: string) => Promise<string | null>;
  /** Full-geometry DXF export via @survey/cad (US2). */
  exportDxf?: (state: ExportWizardState) => Promise<ExportWriterResult>;
}

/** Export job orchestration with worker offload for large datasets. */
export class ExportEngine {
  constructor(private deps: ExportEngineDeps) {}

  getFormats() {
    return getExportFormats();
  }

  cancelExport(_jobId: string): void {
    /* cancel wiring in US9 */
  }

  async startExport(state: ExportWizardState): Promise<string> {
    const jobId = crypto.randomUUID();
    const format = state.format;
    this.deps.bus?.publish("export.started", { jobId, format });

    useProcessingStore.getState().upsertExport({
      id: jobId,
      layerId: state.layerId,
      format,
      scope: state.scope,
      status: "running",
      progress: 0,
      fileName: state.fileName,
    });

    try {
      const fileName = state.fileName || `export-${state.layerId}`;

      let result: { fileName: string; mimeType: string; data: Uint8Array };
      if (state.format === "dxf") {
        if (!this.deps.exportDxf) {
          throw new Error("DXF export is not configured");
        }
        result = await this.deps.exportDxf(state);
      } else {
        const rows = await this.loadRows(state);
        if (rows.length > WORKER_THRESHOLD) {
          const workerResult = (await this.deps.workers.postProcessing("export", {
            kind: "export-layer",
            jobId,
            layerId: state.layerId,
            format,
            scope: state.scope,
            fileName,
            includeGeometry: state.includeGeometry,
            rows,
          })) as {
            fileName: string;
            mimeType: string;
            data: Uint8Array | ArrayBuffer;
          };
          const bytes =
            workerResult.data instanceof Uint8Array
              ? workerResult.data
              : new Uint8Array(workerResult.data);
          result = { ...workerResult, data: bytes };
        } else {
          result = runExport({
            format,
            fileName,
            rows,
            includeGeometry: state.includeGeometry,
          });
        }
      }

      const blob = new Blob([result.data], { type: result.mimeType });
      downloadExportBlob(blob, result.fileName);

      useProcessingStore.getState().upsertExport({
        id: jobId,
        layerId: state.layerId,
        format,
        scope: state.scope,
        status: "completed",
        progress: 100,
        fileName: result.fileName,
      });

      this.deps.bus?.publish("export.completed", {
        jobId,
        fileName: result.fileName,
      });

      return jobId;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Export failed";
      this.deps.bus?.publish("export.failed", { jobId, message });
      throw e;
    }
  }

  async exportFiltered(
    layerId: string,
    querySql: string,
    format: ExportWizardState["format"] = "csv",
  ): Promise<string> {
    const layerName =
      layerId.replace(/-/g, "_").slice(0, 24) || "export";
    return this.startExport({
      layerId,
      format,
      scope: "filtered",
      fileName: `${layerName}-filtered`,
      includeGeometry: true,
      querySql,
    });
  }

  private async loadRows(state: ExportWizardState): Promise<Record<string, unknown>[]> {
    if (state.querySql) {
      try {
        return await this.deps.queryRows(state.querySql);
      } catch {
        const tableId = await this.deps.ensureTable(state.layerId);
        if (!tableId) throw new ExportDataUnavailableError();
        const retrySql = state.querySql.replace(
          /FROM\s+"[^"]+"/i,
          `FROM "${tableId.replace(/"/g, '""')}"`,
        );
        return this.deps.queryRows(retrySql);
      }
    }

    const tableId = await this.deps.ensureTable(state.layerId);
    if (!tableId) {
      throw new ExportDataUnavailableError();
    }

    if (state.scope === "selected" && state.selectedFeatureIds?.length) {
      const ids = state.selectedFeatureIds
        .map((id) => `'${id.replace(/'/g, "''")}'`)
        .join(", ");
      return this.deps.queryRows(
        `SELECT * FROM "${tableId.replace(/"/g, '""')}" WHERE __feature_id IN (${ids})`,
      );
    }

    return this.deps.queryRows(
      `SELECT * FROM "${tableId.replace(/"/g, '""')}"`,
    );
  }
}
