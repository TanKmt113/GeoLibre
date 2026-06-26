export type TopologyWorkerRequest =
  | {
      type: "run";
      jobId: string;
      op: string;
      input: unknown;
    }
  | { type: "cancel"; jobId: string };

export type TopologyWorkerResponse =
  | { type: "progress"; jobId: string; percent: number }
  | { type: "complete"; jobId: string; result: unknown }
  | { type: "error"; jobId: string; message: string };
