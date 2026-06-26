export type CadWorkerRequest =
  | {
      type: "import-dxf";
      jobId: string;
      buffer: ArrayBuffer;
      options?: Record<string, unknown>;
    }
  | {
      type: "export-dxf";
      jobId: string;
      request: Record<string, unknown>;
    }
  | { type: "probe-dxf"; buffer: ArrayBuffer }
  | { type: "cancel"; jobId: string };

export type CadWorkerResponse =
  | {
      type: "progress";
      jobId: string;
      percent: number;
      entityCount: number;
    }
  | {
      type: "batch";
      jobId: string;
      features: GeoJSON.Feature[];
      layers: Array<{ name: string; color?: number }>;
    }
  | {
      type: "complete";
      jobId: string;
      result: unknown;
    }
  | { type: "error"; jobId: string; code: string; message: string };
