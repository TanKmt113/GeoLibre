# Contract: Layer Sync & Map Interaction

**Package**: `@survey/map`  
**Version**: 1.1.0 (Phase 2)  
**Consumers**: `MapCanvas`, feature interaction modules

## LayerSyncController

```typescript
class LayerSyncController {
  constructor(map: maplibregl.Map, deps: {
    getLayers: () => LayerNode[];
    getFeatures: (layerId: string) => VectorLayerData | undefined;
    getStyle: (layerId: string) => StyleDefinition | undefined;
    onLayerClick?: (e: MapLayerClickEvent) => void;
  });

  sync(): void;           // reconcile sources/layers with store
  destroy(): void;

  setFeatureState(layerId: string, featureId: string, state: FeatureState): void;
  clearSelection(layerId?: string): void;
  fitBounds(bbox: BBox, options?: FitBoundsOptions): void;
  flashFeature(layerId: string, featureId: string, durationMs?: number): void;
}

interface FeatureState {
  selected?: boolean;
  hover?: boolean;
  flash?: boolean;
}
```

## MapLibre mapping rules

| GeometryType | MapLibre layers |
|--------------|-----------------|
| Point / MultiPoint | `circle` or `symbol` |
| LineString / MultiLineString | `line` |
| Polygon / MultiPolygon | `fill` + `line` (outline) |

- Source: `geojson` with `promoteId: "id"`
- Source id: `survey-source-{layerId}`
- Layer ids: `survey-layer-{layerId}-{kind}`

## Interaction handlers

| Handler | Input | Output |
|---------|-------|--------|
| `onFeatureClick` | `MapMouseEvent` | `SelectedFeature \| null` |
| `onFeatureHover` | `MapMouseEvent` | `HoveredFeature \| null` |
| `BoxSelectHandler` | drag rectangle | `featureId[]` |
| `queryFeaturesInBox` | `BBox` screen coords | `GeoFeature[]` |

## Popup / Tooltip contract

```typescript
interface FeaturePopupData {
  layerId: string;
  featureId: string;
  title: string;
  attributes: { key: string; value: string }[];
  coordinates: [number, number];
}
```

Rendered by `FeaturePopup` component in app; map package emits data only.

## Commands integration

| Command | Undo |
|---------|------|
| `layer.zoomTo` | restore previous `mapView` |
| `feature.select` | restore selection set |
| `layer.style.patch` | restore previous style |

## Performance

- Debounce `sync()` 16 ms on rapid store updates
- Diff layers by `id` + `revision` — skip unchanged sources
- Remove sources for invisible layers (optional config)
