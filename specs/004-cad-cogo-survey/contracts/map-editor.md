# Contract: Map Editor

**Package**: `@survey/core` (editor-store) + `@survey/geometry` | **UI**: `edit-toolbar.tsx`

## EditToolController

```typescript
interface EditToolController {
  setActiveTool(tool: EditTool | null): void;
  execute(tool: EditTool, params: EditParams): Promise<EditResult>;
  getSelection(): string[];
}

type EditTool =
  | "create-point" | "create-line" | "create-polygon"
  | "move" | "rotate" | "scale" | "mirror"
  | "copy" | "paste" | "delete"
  | "offset" | "trim" | "extend" | "fillet" | "chamfer"
  | "explode" | "join";

interface EditParams {
  featureIds: string[];
  basePoint?: GeoJSON.Position;
  secondPoint?: GeoJSON.Position;
  distance?: number;
  angle?: number;
  radius?: number;
  snapHit?: SnapHit;
}
```

## Command bus

Every mutating operation wraps `Command`:

```typescript
interface EditCommand extends Command {
  tool: EditTool;
  before: FeatureSnapshot[];
  after: FeatureSnapshot[];
}
```

Undo/redo via existing command stack (Phase 1).

## Trim / extend

- Operates on LineString features
- Requires pick of cutting/boundary edge with snap
- Result validated as simple LineString

## Fillet / chamfer

- Two-line selection; radius or chamfer distance parameter
- Produces arc or additional segment at intersection

## Layer guards

- Block edit on `cadMetadata.locked` or `frozen` layers
- Emit `edit.blocked` event with reason

## Events

- `edit.tool-changed` `{ tool }`
- `edit.completed` `{ tool, featureIds }`
- `edit.blocked` `{ reason, layerId }`
