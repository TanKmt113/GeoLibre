import type { EventBus, SurveyEventMap, SurveyMeasurement } from "@survey/core";
import { downloadExportBlob } from "./download.js";
import {
  writeDerivedGeoTiff,
  type GeoTiffExportOptions,
  type GeoTiffRasterInput,
} from "./writers/geotiff.js";
import { lasExportStub, type LasExportRequest } from "./writers/las-export-stub.js";
import {
  exportCrossSectionCsv,
  exportCrossSectionPdf,
  exportProfileCsv,
  exportProfilePdf,
  type ProfileSampleRow,
} from "./writers/profile-export.js";
import {
  viewportDataUrlToBlob,
  viewportFileName,
  type ViewportExportOptions,
} from "./writers/scene-snapshot.js";

export type Export3DFormat =
  | "viewport-png"
  | "viewport-jpeg"
  | "geotiff"
  | "profile-csv"
  | "profile-pdf"
  | "crosssection-csv"
  | "crosssection-pdf"
  | "las"
  | "laz";

export interface Export3DFormatDescriptor {
  id: Export3DFormat;
  label: string;
  implemented: boolean;
  extensions: string[];
}

export const EXPORT_3D_FORMATS: Export3DFormatDescriptor[] = [
  { id: "viewport-png", label: "Viewport PNG", implemented: true, extensions: [".png"] },
  { id: "viewport-jpeg", label: "Viewport JPEG", implemented: true, extensions: [".jpg"] },
  { id: "geotiff", label: "GeoTIFF (derived raster)", implemented: true, extensions: [".tif"] },
  { id: "profile-csv", label: "Terrain profile CSV", implemented: true, extensions: [".csv"] },
  { id: "profile-pdf", label: "Terrain profile PDF", implemented: true, extensions: [".pdf"] },
  { id: "crosssection-csv", label: "Cross-section CSV", implemented: true, extensions: [".csv"] },
  { id: "crosssection-pdf", label: "Cross-section PDF", implemented: true, extensions: [".pdf"] },
  { id: "las", label: "LAS (Phase 6)", implemented: false, extensions: [".las"] },
  { id: "laz", label: "LAZ (Phase 6)", implemented: false, extensions: [".laz"] },
];

export interface SceneReportOptions {
  title?: string;
  includeViewport?: boolean;
}

export interface Export3DEngineDeps {
  bus?: EventBus<SurveyEventMap>;
  /** Returns map+deck viewport as data URL (PNG). */
  captureViewport?: () => Promise<string>;
  resolveGeoTiffRaster?: (layerId: string) => GeoTiffRasterInput | null;
  getMeasurement?: (measurementId: string) => SurveyMeasurement | null;
  resolveProfileSamples?: (
    measurementId: string,
  ) => ProfileSampleRow[] | null;
}

export class Export3DEngine {
  constructor(private readonly deps: Export3DEngineDeps) {}

  getFormats(): Export3DFormatDescriptor[] {
    return EXPORT_3D_FORMATS;
  }

  async exportViewport(
    format: "png" | "jpeg",
    options?: ViewportExportOptions,
  ): Promise<Blob> {
    const jobId = crypto.randomUUID();
    if (!this.deps.captureViewport) {
      throw new Error("Viewport capture is not configured");
    }
    const dataUrl = await this.deps.captureViewport();
    const blob = viewportDataUrlToBlob(dataUrl, format, options?.quality);
    this.publishCompleted(jobId, format);
    return blob;
  }

  async exportGeoTiff(
    layerId: string,
    options?: GeoTiffExportOptions,
  ): Promise<Blob> {
    const jobId = crypto.randomUUID();
    const raster = this.deps.resolveGeoTiffRaster?.(layerId);
    if (!raster) throw new Error(`No exportable raster for layer: ${layerId}`);
    const { blob, fileName } = writeDerivedGeoTiff(raster, {
      ...options,
      fileName: options?.fileName ?? `layer-${layerId}`,
    });
    downloadExportBlob(blob, fileName);
    this.publishCompleted(jobId, "geotiff");
    return blob;
  }

  async exportProfile(
    measurementId: string,
    format: "pdf" | "csv",
  ): Promise<Blob> {
    return this.exportProfileLike(measurementId, format, "profile");
  }

  async exportCrossSection(
    measurementId: string,
    format: "pdf" | "csv",
  ): Promise<Blob> {
    return this.exportProfileLike(measurementId, format, "crossSection");
  }

  async exportSceneReport(options?: SceneReportOptions): Promise<Blob> {
    const jobId = crypto.randomUUID();
    if (options?.includeViewport !== false) {
      const png = await this.exportViewport("png", {
        fileName: options?.title ?? "scene-report",
      });
      this.publishCompleted(jobId, "scene-report");
      return png;
    }
    throw new Error("Scene report requires viewport capture");
  }

  async exportLas(request: LasExportRequest): Promise<never> {
    return lasExportStub.export(request);
  }

  async runDeliverable(input: {
    format: Export3DFormat;
    layerId?: string;
    measurementId?: string;
    fileName?: string;
  }): Promise<string> {
    const jobId = crypto.randomUUID();
    let blob: Blob;
    let fileName = input.fileName ?? "export";

    switch (input.format) {
      case "viewport-png":
        blob = await this.exportViewport("png", { fileName });
        fileName = viewportFileName("png", input.fileName ?? "viewport");
        break;
      case "viewport-jpeg":
        blob = await this.exportViewport("jpeg", { fileName });
        fileName = viewportFileName("jpeg", input.fileName ?? "viewport");
        break;
      case "geotiff":
        if (!input.layerId) throw new Error("layerId required for GeoTIFF export");
        blob = await this.exportGeoTiff(input.layerId, { fileName: input.fileName });
        return jobId;
      case "profile-csv":
        if (!input.measurementId) throw new Error("measurementId required");
        ({ blob, fileName } = exportProfileCsv(
          this.requireSamples(input.measurementId),
          input.fileName ?? "profile",
        ));
        break;
      case "profile-pdf":
        if (!input.measurementId) throw new Error("measurementId required");
        ({ blob, fileName } = await exportProfilePdf(
          this.requireSamples(input.measurementId),
          input.fileName ?? "profile",
        ));
        break;
      case "crosssection-csv":
        if (!input.measurementId) throw new Error("measurementId required");
        ({ blob, fileName } = exportCrossSectionCsv(
          this.requireSamples(input.measurementId),
          input.fileName ?? "cross-section",
        ));
        break;
      case "crosssection-pdf":
        if (!input.measurementId) throw new Error("measurementId required");
        ({ blob, fileName } = await exportCrossSectionPdf(
          this.requireSamples(input.measurementId),
          input.fileName ?? "cross-section",
        ));
        break;
      case "las":
      case "laz":
        await this.exportLas({
          layerId: input.layerId ?? "",
          format: input.format,
          fileName: input.fileName,
        });
        throw new Error("unreachable");
      default:
        throw new Error(`Unsupported 3D export format: ${input.format as string}`);
    }

    downloadExportBlob(blob, fileName);
    this.publishCompleted(jobId, input.format);
    return jobId;
  }

  private requireSamples(measurementId: string): ProfileSampleRow[] {
    const custom = this.deps.resolveProfileSamples?.(measurementId);
    if (custom?.length) return custom;

    const m = this.deps.getMeasurement?.(measurementId);
    if (!m) throw new Error(`Measurement not found: ${measurementId}`);

    if (m.positions3d?.length) {
      let dist = 0;
      const rows: ProfileSampleRow[] = [];
      for (let i = 0; i < m.positions3d.length; i++) {
        const p = m.positions3d[i]!;
        if (i > 0) {
          const prev = m.positions3d[i - 1]!;
          dist += Math.hypot(p[0] - prev[0], p[1] - prev[1]) * 111_320;
        }
        rows.push({
          distanceM: dist,
          elevationM: p[2],
          lng: p[0],
          lat: p[1],
        });
      }
      return rows;
    }

    throw new Error("Measurement has no profile samples");
  }

  private async exportProfileLike(
    measurementId: string,
    format: "pdf" | "csv",
    kind: "profile" | "crossSection",
  ): Promise<Blob> {
    const samples = this.requireSamples(measurementId);
    const title = `${kind}-${measurementId.slice(0, 8)}`;
    const jobId = crypto.randomUUID();
    if (format === "csv") {
      const { blob, fileName } =
        kind === "profile"
          ? exportProfileCsv(samples, title)
          : exportCrossSectionCsv(samples, title);
      downloadExportBlob(blob, fileName);
      this.publishCompleted(jobId, `${kind}-csv`);
      return blob;
    }
    const { blob, fileName } =
      kind === "profile"
        ? await exportProfilePdf(samples, title)
        : await exportCrossSectionPdf(samples, title);
    downloadExportBlob(blob, fileName);
    this.publishCompleted(jobId, `${kind}-pdf`);
    return blob;
  }

  private publishCompleted(jobId: string, format: string): void {
    this.deps.bus?.publish("export3d.completed", { jobId, format });
  }
}

export function createExport3dStack(deps: Export3DEngineDeps) {
  return { engine: new Export3DEngine(deps) };
}
