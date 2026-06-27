import type { EventBus, LayerNode, SurveyEventMap } from "@survey/core";
import { exportLayoutToPdf } from "./pdf-exporter.js";
import type {
  LayoutElement,
  MapFrameSpec,
  PdfExportOptions,
  PrintLayout,
} from "./types.js";

export interface PrintEngineDeps {
  bus?: EventBus<SurveyEventMap>;
  getLayouts: () => PrintLayout[];
  setLayouts: (layouts: PrintLayout[]) => void;
  getLayers?: () => LayerNode[];
  captureMap: (frame: MapFrameSpec) => Promise<string>;
}

export function defaultPrintElements(layerIds: string[] = []): LayoutElement[] {
  return [
    { type: "north-arrow", x: 12, y: 250, sizeMm: 18 },
    { type: "scale-bar", x: 12, y: 12, maxWidthMm: 80 },
    { type: "legend", x: 200, y: 12, layerIds: layerIds.slice(0, 6) },
    { type: "grid", intervalM: 100, labelFormat: "vn2000" },
    {
      type: "title-block",
      x: 80,
      y: 390,
      fields: [
        { key: "Title", value: "Survey map" },
        { key: "CRS", value: "VN-2000" },
        { key: "Date", value: new Date().toLocaleDateString() },
      ],
    },
  ];
}

export class PrintEngine {
  constructor(private deps: PrintEngineDeps) {}

  createLayout(spec: Partial<PrintLayout>): PrintLayout {
    const vectorIds =
      this.deps.getLayers?.().filter((l) => l.type === "vector").map((l) => l.id) ?? [];
    const layout: PrintLayout = {
      id: crypto.randomUUID(),
      name: spec.name ?? "Layout 1",
      pageSize: spec.pageSize ?? "A3",
      dpi: spec.dpi ?? 300,
      mapFrame: spec.mapFrame ?? {
        center: [105.8342, 21.0278],
        zoom: 14,
        crs: "wgs84",
      },
      elements: spec.elements ?? defaultPrintElements(vectorIds),
      crsDisplay: spec.crsDisplay ?? "VN-2000",
    };
    this.deps.setLayouts([...this.deps.getLayouts(), layout]);
    return layout;
  }

  updateLayout(id: string, patch: Partial<PrintLayout>): PrintLayout {
    const layouts = this.deps.getLayouts();
    const index = layouts.findIndex((l) => l.id === id);
    if (index < 0) throw new Error(`Print layout not found: ${id}`);
    const next = { ...layouts[index]!, ...patch, id };
    const updated = [...layouts];
    updated[index] = next;
    this.deps.setLayouts(updated);
    return next;
  }

  async captureMapFrame(layout: PrintLayout): Promise<string> {
    return this.deps.captureMap(layout.mapFrame);
  }

  async exportPdf(layoutId: string, options?: PdfExportOptions): Promise<Blob> {
    const layout = this.findLayout(layoutId);
    this.deps.bus?.publish("print.export.started", { layoutId });
    const mapImage = await this.captureMapFrame(layout);
    const layerNames = new Map(
      (this.deps.getLayers?.() ?? []).map((l) => [l.id, l.name]),
    );
    const blob = await exportLayoutToPdf({
      layout,
      mapImageDataUrl: mapImage,
      options,
      layerNames,
    });
    this.deps.bus?.publish("print.export.completed", { layoutId, pageCount: 1 });
    return blob;
  }

  async preview(layoutId: string): Promise<string> {
    const layout = this.findLayout(layoutId);
    return this.captureMapFrame(layout);
  }

  private findLayout(id: string): PrintLayout {
    const layout = this.deps.getLayouts().find((l) => l.id === id);
    if (!layout) throw new Error(`Print layout not found: ${id}`);
    return layout;
  }
}
