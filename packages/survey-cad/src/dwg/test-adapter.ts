import type { CadImportResult } from "../types.js";
import type { DwgAdapter, DwgImportOptions, DwgProbeResult } from "./adapter-contract.js";

const FIXTURE: CadImportResult = {
  layers: [{ name: "TEST", color: 1 }],
  features: [
    {
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [105.8, 21.0],
          [105.81, 21.01],
        ],
      },
      properties: { cadLayer: "TEST", entityType: "LINE" },
    },
  ],
  warnings: [],
  metadata: { version: "AC1024", entityCount: 1, unit: "metric" },
};

/** In-memory DWG adapter for CI — returns a fixed feature set without parsing binary DWG. */
export const testDwgAdapter: DwgAdapter = {
  id: "test",
  label: "Test DWG adapter (CI)",
  capabilities: {
    import: true,
    export: false,
    versions: ["R2018"],
    cloudBased: false,
    requiresConsent: false,
  },

  async probe(): Promise<DwgProbeResult> {
    return { configured: true, versions: this.capabilities.versions, label: this.label };
  },

  async import(_file: ArrayBuffer, _options: DwgImportOptions): Promise<CadImportResult> {
    return structuredClone(FIXTURE);
  },
};
