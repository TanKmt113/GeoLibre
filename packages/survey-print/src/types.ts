export type PageSizePreset = "A4" | "A3" | "A2" | "A1" | "A0";

export type PageSize =
  | PageSizePreset
  | { widthMm: number; heightMm: number };

export interface MapFrameSpec {
  center: [number, number];
  zoom: number;
  rotation?: number;
  crs: string;
}

export interface TitleBlockField {
  key: string;
  value: string;
}

export type LayoutElement =
  | { type: "north-arrow"; x: number; y: number; sizeMm: number }
  | { type: "scale-bar"; x: number; y: number; maxWidthMm: number }
  | { type: "legend"; x: number; y: number; layerIds: string[] }
  | { type: "grid"; intervalM: number; labelFormat: string }
  | {
      type: "title-block";
      x: number;
      y: number;
      fields: TitleBlockField[];
    }
  | { type: "text"; x: number; y: number; content: string; fontSizePt: number };

export interface PrintLayout {
  id: string;
  name: string;
  pageSize: PageSize;
  dpi: number;
  mapFrame: MapFrameSpec;
  elements: LayoutElement[];
  crsDisplay: string;
}

export interface PdfExportOptions {
  dpi?: number;
  pageSize?: PageSize;
  marginsMm?: { top: number; right: number; bottom: number; left: number };
}
