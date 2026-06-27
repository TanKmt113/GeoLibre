# Contract: 3D Measurement Engine

**Package**: `@survey/measure3d`

## Measure3DEngine

```typescript
interface Measure3DEngine {
  setActiveTool(tool: Measure3DTool | null): void;
  addPoint(lngLatZ: [number, number, number]): void;
  clearPoints(): void;
  compute(): Promise<Measurement3D | null>;
}

type Measure3DTool =
  | "distance" | "area" | "height" | "volume"
  | "cut" | "fill" | "profile" | "crossSection"
  | "slope" | "bearing" | "coordinate";
```

## VolumeRequest

```typescript
interface VolumeRequest {
  surfaceLayerId: string;
  polygon: GeoJSON.Polygon;
  referenceElevation?: number;
}
```

## Integration

- Extends `useMeasurementStore` from `@survey/core` (schema 1.4.0)
- Publishes `measure3d.completed` on event bus

## FR mapping

FR-025–FR-026
