/** deck.gl 3D readiness stub — real integration in Phase 2+. */
export async function getDeckBridge(): Promise<{
  ready: boolean;
  message: string;
}> {
  return {
    ready: false,
    message: "deck.gl overlay reserved for 3D mode (Phase 2)",
  };
}
