export type CogoWorkerRequest =
  | {
      type: "run";
      jobId: string;
      op: string;
      input: Record<string, unknown>;
    }
  | { type: "cancel"; jobId: string };

export type CogoWorkerResponse =
  | { type: "progress"; jobId: string; percent: number }
  | { type: "complete"; jobId: string; result: unknown }
  | { type: "error"; jobId: string; code: string; message: string };
