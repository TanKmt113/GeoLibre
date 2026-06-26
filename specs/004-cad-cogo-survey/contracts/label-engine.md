# Contract: Label Engine

**Package**: `@survey/map/label-controller.ts` | **Store**: label rules in layer style

## LabelEngine

```typescript
interface LabelEngine {
  setRules(rules: LabelRule[]): void;
  syncMap(map: maplibregl.Map, layers: LayerSnapshot[]): void;
  evaluateScale(zoom: number): LabelRule[];
}

interface LabelRule {
  id: string;
  layerId: string;
  expression: string;        // e.g. "{name}\n{area_m2}"
  minScale?: number;
  maxScale?: number;
  priority: number;
  rotation?: number | "field:bearing";
  halo: boolean;
  placement: "point" | "line" | "polygon";
}
```

## MapLibre mapping

| Rule field | MapLibre property |
|------------|-------------------|
| `expression` | `text-field` (formatted) |
| `minScale` / `maxScale` | `minzoom` / `maxzoom` |
| `priority` | sort key + `symbol-sort-key` |
| `halo` | `text-halo-color`, `text-halo-width` |
| collision | `text-allow-overlap: false`, `symbol-placement` |

## Collision / declutter

- Lower priority labels hidden when collision detected
- Line labels use `symbol-placement: line`
- Polygon labels use centroid placement

## Events

- `labels.rules-changed` `{ layerId, count }`

## UI

`label-rules-panel.tsx` — per-layer rule editor bound to project persistence.
