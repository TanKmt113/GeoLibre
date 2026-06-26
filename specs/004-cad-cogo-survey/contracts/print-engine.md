# Contract: Print Engine

**Package**: `@survey/print` | **UI**: `print-composer.tsx`

## PrintEngine

```typescript
interface PrintEngine {
  createLayout(spec: Partial<PrintLayout>): PrintLayout;
  updateLayout(id: string, patch: Partial<PrintLayout>): PrintLayout;
  exportPdf(layoutId: string, options?: PdfExportOptions): Promise<Blob>;
  preview(layoutId: string): Promise<string>; // data URL thumbnail
}

interface MapFrameSpec {
  center: [number, number];
  zoom: number;
  rotation?: number;
  crs: string;
}

type LayoutElement =
  | { type: "north-arrow"; x: number; y: number; sizeMm: number }
  | { type: "scale-bar"; x: number; y: number; maxWidthMm: number }
  | { type: "legend"; x: number; y: number; layerIds: string[] }
  | { type: "grid"; intervalM: number; labelFormat: string }
  | { type: "title-block"; x: number; y: number; fields: TitleBlockField[] }
  | { type: "text"; x: number; y: number; content: string; fontSizePt: number };
```

## PdfExportOptions

```typescript
interface PdfExportOptions {
  dpi?: number;           // default 300
  pageSize?: PageSize;    // A4–A0 or custom mm
  marginsMm?: { top: number; right: number; bottom: number; left: number };
}
```

## Rendering pipeline

1. Capture map canvas at layout scale (MapLibre `preserveDrawingBuffer`)
2. Compose vector elements with `pdf-lib`
3. Embed raster map frame + draw north arrow, scale bar, grid labels

## Validation

- Warn if label density exceeds legibility threshold before export
- Scale bar must match map scale within 1% (SC-007)

## Persistence

`PrintLayout` stored in project schema 1.3.0 (`printLayouts[]`).

## Events

- `print.export.started` `{ layoutId }`
- `print.export.completed` `{ layoutId, pageCount }`
