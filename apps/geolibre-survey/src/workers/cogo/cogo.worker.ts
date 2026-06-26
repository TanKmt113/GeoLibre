/** Phase 4 COGO worker — batch operations in US3. */
self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.type === "run") {
    self.postMessage({
      type: "error",
      jobId: msg.jobId,
      code: "COGO_NOT_IMPLEMENTED",
      message: "COGO worker pending US3 implementation",
    });
  }
};
