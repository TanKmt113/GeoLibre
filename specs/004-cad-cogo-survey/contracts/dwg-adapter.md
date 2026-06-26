# Contract: DWG Adapter

**Package**: `@survey/cad/dwg` | **Registry**: `DwgAdapterRegistry`

## DwgAdapter

```typescript
interface DwgAdapter {
  readonly id: string;
  readonly label: string;
  readonly capabilities: DwgCapabilities;
  probe(): Promise<DwgProbeResult>;
  import(file: ArrayBuffer, options: DwgImportOptions): Promise<CadImportResult>;
  export?(request: DwgExportRequest): Promise<ArrayBuffer>;
}

interface DwgCapabilities {
  import: boolean;
  export: boolean;
  versions: string[];              // e.g. ["R2018"]
  cloudBased: boolean;
  requiresConsent: boolean;
}

interface DwgImportOptions extends DxfImportOptions {
  consentToken?: string;           // required when cloudBased
}
```

## DwgAdapterRegistry

```typescript
interface DwgAdapterRegistry {
  register(adapter: DwgAdapter): void;
  unregister(id: string): void;
  list(): DwgAdapterInfo[];
  get(id: string): DwgAdapter | undefined;
  getDefault(): DwgAdapter | undefined;
}
```

## Phase 4 shipped adapters

| ID | Purpose |
|----|---------|
| `stub` | Returns `DWG_ADAPTER_NOT_CONFIGURED` |
| `test` | In-memory fixture for CI |

## Plugin registration

```typescript
// plugin manifest extension
{
  "dwgAdapters": [{ "module": "./my-dwg-adapter.js", "id": "oda-cloud" }]
}
```

## UI contract

- File picker accepts `.dwg`
- If no adapter configured → dialog with adapter list + documentation link
- Cloud adapters show consent checkbox before upload

## Errors

| Code | Meaning |
|------|---------|
| `DWG_ADAPTER_NOT_CONFIGURED` | No backend |
| `DWG_ADAPTER_TIMEOUT` | External service |
| `DWG_UNSUPPORTED_VERSION` | Version not in capabilities |
