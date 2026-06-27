import {
  DwgAdapterError,
  type DwgAdapter,
  type DwgImportOptions,
  type DwgProbeResult,
} from "./adapter-contract.js";

/** Default Phase 4 adapter — surfaces configuration guidance instead of parsing DWG. */
export const stubDwgAdapter: DwgAdapter = {
  id: "stub",
  label: "No DWG adapter configured",
  capabilities: {
    import: false,
    export: false,
    versions: [],
    cloudBased: false,
    requiresConsent: false,
  },

  async probe(): Promise<DwgProbeResult> {
    return { configured: false, versions: [], label: this.label };
  },

  async import(_file: ArrayBuffer, _options: DwgImportOptions) {
    throw new DwgAdapterError(
      "DWG_ADAPTER_NOT_CONFIGURED",
      "DWG import requires a configured adapter. Install a DWG plugin or use DXF.",
    );
  },
};
