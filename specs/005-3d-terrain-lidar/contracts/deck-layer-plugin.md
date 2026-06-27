# Contract: deck.gl Layer Plugin

**Package**: `@survey/plugins` + `@survey/map/deck-overlay.ts`

## DeckLayerPlugin

```typescript
interface DeckLayerPlugin {
  id: string;
  label: string;
  layerTypes: DeckLayerType[];
  createLayer(ctx: DeckLayerContext): deck.Layer | null;
  updateLayer(layer: deck.Layer, ctx: DeckLayerContext): deck.Layer;
  onRemove?(layer: deck.Layer): void;
}

type DeckLayerType =
  | "geojson" | "pointcloud" | "tile3d" | "bitmap" | "terrain"
  | "text" | "scenegraph" | "polygon" | "scatterplot" | "path" | "trips";

interface DeckLayerContext {
  map: maplibregl.Map;
  layer: GeoLibreLayer;
  viewMode: ViewMode;
  opacity: number;
  visible: boolean;
}
```

## DeckOverlayController

```typescript
interface DeckOverlayController {
  mount(map: maplibregl.Map): void;
  unmount(): void;
  sync(layers: GeoLibreLayer[]): void;
  pick(x: number, y: number): PickInfo | null;
}
```

## FR mapping

FR-006–FR-007
