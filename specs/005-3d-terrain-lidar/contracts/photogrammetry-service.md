# Contract: Photogrammetry Service

**Package**: `@survey/photogrammetry`

## PhotogrammetryEngine

```typescript
interface PhotogrammetryEngine {
  import(bundle: PhotogrammetryImportBundle): Promise<PhotogrammetryMission>;
  getMission(layerId: string): PhotogrammetryMission | null;
  setVisibility(layerId: string, flags: PhotogrammetryVisibility): void;
}

interface PhotogrammetryImportBundle {
  flightLines?: GeoJSON.FeatureCollection;
  cameraStations?: CameraStation[] | GeoJSON.FeatureCollection;
  gcps?: GeoJSON.FeatureCollection;
  tiePoints?: GeoJSON.FeatureCollection;
  footprints?: GeoJSON.FeatureCollection;
  missionBoundary?: GeoJSON.Polygon;
  statistics?: FlightStatistics;
}
```

## Supported import formats (Phase 5)

- GeoJSON (features with typed properties)
- CSV (camera stations: id, x, y, z, omega, phi, kappa)

## FR mapping

FR-024
