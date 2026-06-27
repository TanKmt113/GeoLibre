# Contract: Phase 6 Stubs (out of scope for Phase 5 production)

**Package**: `@survey/core/interfaces/stubs.ts` (extend)

## Tile3DRuntimeStub

```typescript
interface Tile3DRuntimeStub {
  readonly status: "stub";
  readonly note: "Full Cesium 3D Tiles runtime deferred to Phase 6";
  ping(): Promise<StubPingResult>;
  // Deck Tile3DLayer plugin registers but load() returns stub error
}
```

## BimStub (unchanged from Phase 4)

IFC / BIM viewing — interface only.

## CollaborationStub

```typescript
interface CollaborationStub {
  readonly status: "stub";
  ping(): Promise<{ plannedPhase: 6; features: ["multi-user", "cloud-sync", "ai-assistant"] }>;
}
```

## IoT / DigitalTwinStub

Interface registration only; no UI in Phase 5.

## UI behavior (Phase 5)

- Add Data menu may show BIM / 3D Tiles / Collaboration entries with **Phase 6** badge
- `Tile3DLayer` deck plugin: probe returns stub; no tile fetch

## FR mapping

FR-042
