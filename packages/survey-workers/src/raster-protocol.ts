export type RasterWorkerRequest =
  | { type: "decode-tile"; jobId: string; tileKey: string; buffer: ArrayBuffer }
  | {
      type: "analyze";
      jobId: string;
      recipe: Record<string, unknown>;
    }
  | {
      type: "histogram";
      jobId: string;
      sourceId: string;
      band: number;
      bins?: number;
      values?: Float32Array;
    }
  | { type: "cancel"; jobId: string };

export type RasterWorkerResponse =
  | { type: "progress"; jobId: string; percent: number }
  | { type: "tile-ready"; jobId: string; tileKey: string; rgba: ArrayBuffer }
  | { type: "analysis-ready"; jobId: string; outputLayerId: string }
  | { type: "histogram-ready"; jobId: string; bins: number[]; counts: number[] }
  | { type: "error"; jobId: string; code: string; message: string };
