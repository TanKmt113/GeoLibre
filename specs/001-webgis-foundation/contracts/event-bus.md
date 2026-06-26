# Contract: Event Bus

**Package**: `@survey/core/events`  
**Version**: 1.0.0 (Phase 1)

## Overview

Typed publish/subscribe bus. **Not** Node.js `EventEmitter`. Handlers receive immutable event payloads.

## EventBus API

```typescript
class EventBus<TMap extends EventMap> {
  subscribe<K extends keyof TMap>(
    type: K,
    handler: (event: TMap[K]) => void
  ): Unsubscribe;

  publish<K extends keyof TMap>(
    type: K,
    event: TMap[K]
  ): void;

  once<K extends keyof TMap>(
    type: K,
    handler: (event: TMap[K]) => void
  ): Unsubscribe;
}

type Unsubscribe = () => void;
```

## SurveyEventMap (Phase 1)

```typescript
interface SurveyEventMap {
  "layer.added": { layerId: string; layerType: LayerType };
  "layer.removed": { layerId: string };
  "layer.updated": { layerId: string; patch: Partial<LayerNode> };
  "map.moved": { mapView: MapViewState };
  "project.saved": { projectId: string };
  "project.opened": { projectId: string };
  "file.imported": { fileName: string; mimeType: string };
  "worker.started": { jobId: string; workerType: WorkerType };
  "worker.progress": { jobId: string; percent: number; stage?: string };
  "worker.finished": {
    jobId: string;
    result?: unknown;
    error?: string;
  };
}
```

## Rules

1. **Immutability**: Publishers MUST NOT mutate event objects after publish.
2. **Sync handlers**: Handlers run synchronously in registration order; keep handlers &lt;5ms.
3. **No re-entrancy guarantee**: Handlers MUST NOT publish the same event type recursively.
4. **Unsubscribe**: Always return cleanup function; components unsubscribe on unmount.
5. **No global singleton in tests**: Export `createEventBus()` factory; app holds single instance in provider.

## Integration points

| Publisher | Events |
|-----------|--------|
| Layer module | `layer.*` |
| Map module | `map.moved` |
| Project module | `project.*` |
| WorkerManager | `worker.*` |
| CommandBus | delegates to modules after state commit |

## TanStack Query bridge

`worker.finished` invalidates query keys `["worker-job", jobId]` for progress UIs.

## Future events (reserved, not Phase 1)

- `coordinate.converted`
- `plugin.loaded` / `plugin.error`
