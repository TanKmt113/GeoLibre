/** Shared stub worker logic for Phase 1. */
export function runStubWorker(
  jobId: string,
  stages: string[],
  post: (msg: unknown) => void,
): void {
  let step = 0;
  const interval = setInterval(() => {
    if (step >= stages.length) {
      clearInterval(interval);
      post({ kind: "complete", jobId, result: { ok: true, stub: true } });
      return;
    }
    const percent = Math.round(((step + 1) / stages.length) * 100);
    post({
      kind: "progress",
      jobId,
      percent,
      stage: stages[step],
    });
    step++;
  }, 400);
}

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "run") {
    runStubWorker(msg.jobId, ["init", "process", "finalize"], (m) =>
      self.postMessage(m),
    );
  }
};
