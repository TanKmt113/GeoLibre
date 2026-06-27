export interface Phase6StubPing {
  status: "stub";
  plannedPhase: 6;
  message: string;
}

export interface Tile3DRuntimeStub {
  readonly status: "stub";
  readonly note: string;
  ping(): Promise<Phase6StubPing>;
}

export const tile3DRuntimeStub: Tile3DRuntimeStub = {
  status: "stub",
  note: "Full Cesium 3D Tiles runtime deferred to Phase 6",
  ping: async () => ({
    status: "stub",
    plannedPhase: 6,
    message: tile3DRuntimeStub.note,
  }),
};

/** IFC / BIM viewing — interface only until Phase 6. */
export interface BimStubPhase6 {
  readonly status: "stub";
  readonly supportedFormats: ("ifc")[];
  ping(): Promise<Phase6StubPing>;
}

export const bimStubPhase6: BimStubPhase6 = {
  status: "stub",
  supportedFormats: ["ifc"],
  ping: async () => ({
    status: "stub",
    plannedPhase: 6,
    message: "IFC / BIM viewing deferred to Phase 6",
  }),
};

export interface CollaborationStub {
  readonly status: "stub";
  ping(): Promise<{
    plannedPhase: 6;
    features: ["multi-user", "cloud-sync", "ai-assistant"];
  }>;
}

export const collaborationStub: CollaborationStub = {
  status: "stub",
  ping: async () => ({
    plannedPhase: 6,
    features: ["multi-user", "cloud-sync", "ai-assistant"],
  }),
};

export interface DigitalTwinStub {
  readonly status: "stub";
  ping(): Promise<Phase6StubPing>;
}

export const digitalTwinStub: DigitalTwinStub = {
  status: "stub",
  ping: async () => ({
    status: "stub",
    plannedPhase: 6,
    message: "IoT / digital twin interfaces — Phase 6",
  }),
};
