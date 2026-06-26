/** Phase 4 shared types referenced from core (avoid circular package deps). */

export interface PrintLayout {
  id: string;
  name: string;
  pageSize: string | { widthMm: number; heightMm: number };
  dpi: number;
  mapFrame: {
    center: [number, number];
    zoom: number;
    rotation?: number;
    crs: string;
  };
  elements: Array<Record<string, unknown>>;
  crsDisplay: string;
}
