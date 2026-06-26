# Contract: Import Engine

**Package**: `@survey/import`  
**Version**: 1.0.0 (Phase 2)  
**Consumers**: `apps/geolibre-survey`, `@survey/plugins`, import workers

## Overview

Unified browser-side import pipeline. All parsing occurs in Web Workers; main thread orchestrates detection, preview UI, layer creation, and progress.

## Core classes

```typescript
/** Singleton orchestrator — constructed in app Providers. */
class ImportManager {
  constructor(deps: {
    registry: ImporterRegistry;
    workers: WorkerManager;
    bus: EventBus<SurveyEventMap>;
    featureStore: FeatureStoreApi;
    projectStore: ProjectStoreApi;
    commands: CommandBus;
  });

  /** Handle FileList from drop or picker. */
  enqueueFiles(files: File[]): Promise<void>;

  /** User confirmed preview — run full parse + layer build. */
  confirmImport(preview: ImportPreview): Promise<string>; // returns layerId

  cancelJob(jobId: string): void;
  retryJob(jobId: string): Promise<void>;
}

class ImporterRegistry {
  register(importer: ImporterRegistration): () => void;
  detect(file: File): ImporterRegistration | null;
  list(): ImporterRegistration[];
}

class FileDetector {
  detect(file: File, registry: ImporterRegistry): ImporterRegistration | null;
  // Order: extension match → mime → magic bytes (first 4 bytes)
}

class ImportPipeline {
  runStages(job: ImportJob, file: File, options: ImportUserOptions): AsyncGenerator<PipelineStage>;
  // Stages: detect → preview → validate → parse → buildLayer
}
```

## Events published

| Event | Payload |
|-------|---------|
| `import.started` | `{ jobId, fileName, formatId }` |
| `import.progress` | `{ jobId, percent, stage }` |
| `import.previewReady` | `{ jobId, preview: ImportPreview }` |
| `import.completed` | `{ jobId, layerId }` |
| `import.failed` | `{ jobId, error: ImportError }` |
| `import.cancelled` | `{ jobId }` |

## LayerBuilder

```typescript
interface LayerBuilder {
  fromGeoJSON(
    features: GeoFeature[],
    meta: { fileName: string; formatId: string; jobId: string },
  ): { layer: LayerNode; style: StyleDefinition };
}
```

## GeoJSON utilities (`@survey/import/geo`)

```typescript
function calculateBounds(features: GeoFeature[]): BBox;
function countFeatures(fc: GeoJSON.FeatureCollection): number;
function detectGeometryType(features: GeoFeature[]): GeometryType | "mixed";
function validateFeatureCollection(fc: unknown): ValidationResult;
interface GeometryRepair {
  repair(feature: GeoFeature): GeoFeature; // stub Phase 2
}
```

## Error contract

All errors map to `ImportErrorCode`; user-facing message via i18n key `import.errors.{code}`.

## Performance contract

- Main thread parse: **forbidden** (throws in dev if detected).
- Files &gt; `ImportConfig.fullReadMaxBytes` (default 8 MB): chunked read only.
- Preview sample: max **50** features / **100** tabular rows.
