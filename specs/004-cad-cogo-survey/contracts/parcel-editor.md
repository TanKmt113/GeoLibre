# Contract: Parcel Editor

**Package**: `@survey/parcel` | **UI**: `parcel-editor-panel.tsx`

## ParcelEditor

```typescript
interface ParcelEditor {
  split(input: ParcelSplitInput): Promise<ParcelEditResult>;
  merge(input: ParcelMergeInput): Promise<ParcelEditResult>;
  adjustBoundary(input: ParcelAdjustInput): Promise<ParcelEditResult>;
  editVertex(input: VertexEditInput): Promise<ParcelEditResult>;
}

interface ParcelSplitInput {
  featureId: string;
  cutLine: GeoJSON.LineString;
  snapContext?: SnapHit;
}

interface ParcelMergeInput {
  featureIds: string[];
}

interface ParcelEditResult {
  success: boolean;
  newFeatureIds?: string[];
  removedFeatureIds?: string[];
  areaDelta?: number;
  topologyReport: TopologyValidationReport;
  error?: { code: string; message: string };
}
```

## Command bus integration

All successful edits emit undoable commands:

```typescript
createSplitParcelCommand(result: ParcelEditResult): Command
createMergeParcelCommand(result: ParcelEditResult): Command
createVertexEditCommand(result: ParcelEditResult): Command
```

## Pre-commit guards

1. `TopologyEngine.validate` on proposed geometry
2. Reject if target on locked/frozen CAD layer
3. Area conservation check: `|sum(new) - original| / original < 0.001%`

## Dependencies

- `SnapEngine` for vertex operations
- `TopologyEngine` for split/merge validation
- `@survey/core` FeatureStore mutations

## Errors

| Code | Meaning |
|------|---------|
| `PARCEL_LOCKED_LAYER` | Layer frozen/locked |
| `PARCEL_TOPOLOGY_FAIL` | Overlap/gap detected |
| `PARCEL_INVALID_CUT` | Cut line does not split polygon |
