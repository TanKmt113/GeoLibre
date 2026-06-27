import type { DwgAdapter, DwgImportOptions, DwgProbeResult } from "./adapter-contract.js";
import { DwgAdapterError } from "./adapter-contract.js";

/** In-browser DWG import via LibreDWG WASM (worker-backed). */
export const libredwgDwgAdapter: DwgAdapter = {
  id: "libredwg",
  label: "LibreDWG (browser)",
  capabilities: {
    import: true,
    export: false,
    versions: ["R2000", "R2004", "R2007", "R2010", "R2013", "R2018"],
    cloudBased: false,
    requiresConsent: false,
  },

  async probe(): Promise<DwgProbeResult> {
    return {
      configured: true,
      versions: this.capabilities.versions,
      label: this.label,
    };
  },

  async import(_file: ArrayBuffer, _options: DwgImportOptions): Promise<never> {
    throw new DwgAdapterError(
      "DWG_ADAPTER_NOT_CONFIGURED",
      "LibreDWG adapter must run in the CAD worker",
    );
  },
};
