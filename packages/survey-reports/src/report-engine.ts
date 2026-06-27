import type { EventBus, GeoFeature, SurveyEventMap } from "@survey/core";
import type { CogoResult } from "@survey/cogo";
import { runExport } from "@survey/export";
import { renderReportPdf } from "./pdf-renderer.js";
import {
  LARGE_REPORT_ROW_THRESHOLD,
  type ReportData,
} from "./report-data.js";
import {
  buildAreaReport,
  buildBearingReport,
  buildParcelReport,
} from "./templates/area-report.js";
import { buildCoordinateTable } from "./templates/coordinate-table.js";
import { buildTraverseReport } from "./templates/traverse-report.js";
import type {
  ReportArtifact,
  ReportFormat,
  ReportRequest,
  ReportTemplateInfo,
  ReportType,
} from "./types.js";

export interface ReportTemplatePlugin {
  id: string;
  label: string;
  type: ReportType;
  render: (request: ReportRequest, data: ReportData) => Promise<Blob>;
}

export interface ReportEngineDeps {
  bus?: EventBus<SurveyEventMap>;
  getFeatures: (layerIds: string[]) => GeoFeature[];
  getCogoResult: (jobId: string) => CogoResult | undefined;
  runTraverseFromInput?: (input: Record<string, unknown>) => CogoResult;
  getPluginTemplates?: () => ReportTemplatePlugin[];
  crsDisplay?: string;
  onReportQueued?: (job: {
    id: string;
    type: ReportType;
    format: ReportFormat;
    rowCount: number;
  }) => void;
}

const BUILTIN_TEMPLATES: ReportTemplateInfo[] = [
  { id: "coordinate", label: "Coordinate table", type: "coordinate" },
  { id: "traverse", label: "Traverse", type: "traverse" },
  { id: "area", label: "Area", type: "area" },
  { id: "parcel", label: "Parcel", type: "parcel" },
  { id: "bearing", label: "Bearing", type: "bearing" },
  { id: "consolidated", label: "Consolidated", type: "consolidated" },
];

export class ReportEngine {
  private queue = new Map<string, Promise<ReportArtifact>>();

  constructor(private deps: ReportEngineDeps) {}

  listTemplates(): ReportTemplateInfo[] {
    const plugin = (this.deps.getPluginTemplates?.() ?? []).map((t) => ({
      id: t.id,
      label: t.label,
      type: t.type,
    }));
    return [...BUILTIN_TEMPLATES, ...plugin];
  }

  async generate(request: ReportRequest): Promise<ReportArtifact> {
    const reportId = crypto.randomUUID();
    const data = await this.collectData(request);
    const rowCount = data.rows.length;

    if (rowCount > LARGE_REPORT_ROW_THRESHOLD) {
      const existing = this.queue.get(reportId);
      if (existing) return existing;
      this.deps.onReportQueued?.({
        id: reportId,
        type: request.type,
        format: request.format,
        rowCount,
      });
      const job = this.runGeneration(reportId, request, data);
      this.queue.set(reportId, job);
      return job;
    }

    return this.runGeneration(reportId, request, data);
  }

  private async runGeneration(
    reportId: string,
    request: ReportRequest,
    data: ReportData,
  ): Promise<ReportArtifact> {
    this.deps.bus?.publish("report.generation.started", {
      reportId,
      type: request.type,
    });

    const plugin = this.deps
      .getPluginTemplates?.()
      ?.find((t) => t.id === request.options?.title);
    const blob = plugin
      ? await plugin.render(request, data)
      : await this.renderBuiltin(request, data);

    const artifact: ReportArtifact = {
      id: reportId,
      blob,
      filename: this.filename(request, data.title),
      rowCount: data.rows.length,
    };

    this.deps.bus?.publish("report.generation.completed", {
      reportId,
      format: request.format,
    });
    this.queue.delete(reportId);
    return artifact;
  }

  private async collectData(request: ReportRequest): Promise<ReportData> {
    const layers = request.layerIds ?? [];
    const features = layers.length ? this.deps.getFeatures(layers) : [];
    const crs = this.deps.crsDisplay ?? "VN-2000";

    switch (request.type) {
      case "coordinate":
        return buildCoordinateTable(features, crs);
      case "traverse": {
        let result =
          request.cogoJobId && this.deps.getCogoResult(request.cogoJobId);
        if (!result && request.options?.traverseInput) {
          result = this.deps.runTraverseFromInput?.(request.options.traverseInput);
        }
        if (!result) throw new Error("Traverse COGO result not found");
        return buildTraverseReport(result);
      }
      case "area":
        return buildAreaReport(features);
      case "parcel":
        return buildParcelReport(features);
      case "bearing":
        return buildBearingReport(features);
      case "consolidated": {
        const coord = buildCoordinateTable(features, crs);
        const area = buildAreaReport(features);
        return {
          title: "Consolidated survey report",
          columns: [...coord.columns, ...area.columns.filter((c) => !coord.columns.includes(c))],
          rows: [...coord.rows, ...area.rows.map((r) => ({ section: "area", ...r }))],
          summary: { ...coord.summary, ...area.summary },
        };
      }
      default:
        throw new Error(`Unsupported report type: ${request.type}`);
    }
  }

  private async renderBuiltin(
    request: ReportRequest,
    data: ReportData,
  ): Promise<Blob> {
    if (request.format === "pdf") {
      const bytes = await renderReportPdf(data);
      return new Blob([bytes], { type: "application/pdf" });
    }

    const exportFormat = request.format === "xlsx" ? "excel" : "csv";
    const baseName = data.title.replace(/\s+/g, "-").toLowerCase();
    const writer = runExport({
      format: exportFormat,
      fileName: baseName,
      rows: data.rows,
      includeGeometry: false,
    });

    return new Blob([writer.data], { type: writer.mimeType });
  }

  private filename(request: ReportRequest, title: string): string {
    const base = title.replace(/\s+/g, "-").toLowerCase();
    const ext =
      request.format === "pdf" ? ".pdf" : request.format === "xlsx" ? ".xlsx" : ".csv";
    return base.endsWith(ext) ? base : `${base}${ext}`;
  }
}
