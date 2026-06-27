export type TerrainAnalysisWorkerRequest =
  | {
      type: "viewshed";
      jobId: string;
      layerId: string;
      grid: {
        width: number;
        height: number;
        originX: number;
        originY: number;
        resX: number;
        resY: number;
        nodata: number | null;
        bounds: [number, number, number, number];
        elevations: Float32Array;
      };
      observer: [number, number, number];
      radiusM: number;
    }
  | {
      type: "line-of-sight";
      jobId: string;
      layerId: string;
      grid: {
        width: number;
        height: number;
        originX: number;
        originY: number;
        resX: number;
        resY: number;
        nodata: number | null;
        bounds: [number, number, number, number];
        elevations: Float32Array;
      };
      from: [number, number, number];
      to: [number, number, number];
    }
  | {
      type: "watershed";
      jobId: string;
      layerId: string;
      grid: {
        width: number;
        height: number;
        originX: number;
        originY: number;
        resX: number;
        resY: number;
        nodata: number | null;
        bounds: [number, number, number, number];
        elevations: Float32Array;
      };
      pourPoint: [number, number];
    }
  | { type: "cancel"; jobId: string };

export type TerrainAnalysisWorkerResponse =
  | { type: "progress"; jobId: string; percent: number }
  | {
      type: "mask-ready";
      jobId: string;
      mask: ArrayBuffer;
      width: number;
      height: number;
    }
  | { type: "result-ready"; jobId: string; resultLayerId: string }
  | {
      type: "los-result";
      jobId: string;
      clear: boolean;
      obstruction?: [number, number, number];
      samples?: number;
    }
  | { type: "error"; jobId: string; code: string; message: string };
