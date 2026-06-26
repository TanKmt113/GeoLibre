/** Phase 4 topology worker — JSTS ops in US6. */
self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.type === "run") {
    self.postMessage({
      type: "error",
      jobId: msg.jobId,
      message: "Topology worker pending US6 implementation",
    });
  }
};
