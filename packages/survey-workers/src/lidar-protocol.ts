export type LidarWorkerRequest =
  | { type: "parse-chunk"; jobId: string; buffer: ArrayBuffer; format: "las" | "laz" }
  | { type: "build-octree"; jobId: string; datasetId: string }
  | { type: "copc-open"; jobId: string; url: string }
  | { type: "cancel"; jobId: string };

export type LidarWorkerResponse =
  | { type: "progress"; jobId: string; percent: number }
  | {
      type: "batch";
      jobId: string;
      points: Float32Array;
      count: number;
      bounds: [number, number, number, number, number, number];
    }
  | { type: "octree-ready"; jobId: string; datasetId: string; rootKey: string }
  | { type: "complete"; jobId: string; result: unknown }
  | { type: "error"; jobId: string; code: string; message: string };
