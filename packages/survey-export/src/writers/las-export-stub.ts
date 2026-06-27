export interface LasExportRequest {
  layerId: string;
  format: "las" | "laz";
  fileName?: string;
}

export class LasExportNotAvailableError extends Error {
  readonly code = "LAS_EXPORT_PHASE6";

  constructor() {
    super(
      "LAS/LAZ export is planned for Phase 6. Use COPC or LAZ import for visualization in Phase 5.",
    );
    this.name = "LasExportNotAvailableError";
  }
}

/** Phase 5 stub — always throws with Phase 6 guidance. */
export const lasExportStub = {
  status: "stub" as const,
  async export(_request: LasExportRequest): Promise<never> {
    throw new LasExportNotAvailableError();
  },
};
