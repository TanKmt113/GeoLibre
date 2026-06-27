import type { CadImportResult, DxfImportOptions, DxfExportRequest } from "../types.js";

/** DWG adapter capability flags (see specs/004-cad-cogo-survey/contracts/dwg-adapter.md). */
export interface DwgCapabilities {
  import: boolean;
  export: boolean;
  versions: string[];
  cloudBased: boolean;
  requiresConsent: boolean;
}

export interface DwgProbeResult {
  configured: boolean;
  versions: string[];
  label?: string;
}

export interface DwgImportOptions extends DxfImportOptions {
  /** Required when `capabilities.cloudBased` and `requiresConsent` are true. */
  consentToken?: string;
}

export interface DwgExportRequest extends DxfExportRequest {
  consentToken?: string;
}

export type DwgAdapterErrorCode =
  | "DWG_ADAPTER_NOT_CONFIGURED"
  | "DWG_ADAPTER_TIMEOUT"
  | "DWG_UNSUPPORTED_VERSION"
  | "DWG_CONSENT_REQUIRED";

export class DwgAdapterError extends Error {
  constructor(
    readonly code: DwgAdapterErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DwgAdapterError";
  }
}

/**
 * Cloud adapter consent flow (Phase 4 contract):
 * 1. User picks a `.dwg` file; UI resolves the active adapter from `DwgAdapterRegistry`.
 * 2. When `capabilities.cloudBased && requiresConsent`, show a consent dialog with
 *    provider name, data-handling summary, and an external privacy/documentation link.
 * 3. User must explicitly opt in; the app stores a session-scoped `consentToken` only in memory.
 * 4. `import()` / `export()` receive `consentToken` in options; adapters reject uploads without it.
 * 5. Consent tokens and file bytes must not be written to `.geolibre.json` or checkpoints.
 */
export interface DwgAdapter {
  readonly id: string;
  readonly label: string;
  readonly capabilities: DwgCapabilities;
  probe(): Promise<DwgProbeResult>;
  import(file: ArrayBuffer, options: DwgImportOptions): Promise<CadImportResult>;
  export?(request: DwgExportRequest): Promise<ArrayBuffer>;
}

export interface DwgAdapterInfo {
  id: string;
  label: string;
  capabilities: DwgCapabilities;
  pluginId?: string;
  configured: boolean;
}
