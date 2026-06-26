# Contract: CRS Detection

**Package**: `@survey/coords` — `CrsDetector`

## CrsDetector

```typescript
interface CrsDetector {
  detectFromFile(meta: FileCrsMeta): Promise<CrsDetectionResult>;
  detectFromBounds(bounds: BBox, sampleCoords: [number, number][]): Promise<CrsDetectionResult>;
  detectFromPrj(wkt: string): Promise<CrsDetectionResult>;
}

interface FileCrsMeta {
  formatId: string;
  crsField?: unknown;       // GeoJSON crs
  prjText?: string;
  fileName?: string;
}

interface CrsDetectionResult {
  projectionId: string | null;
  label: string;
  confidence: number;       // 0–1
  requiresWizard: boolean;    // true if confidence < 0.8
  candidates: Array<{ projectionId: string; label: string; confidence: number }>;
}
```

## Heuristics (priority order)

1. Explicit EPSG / WKT / PRJ parse
2. GeoJSON `crs` member (legacy)
3. Coordinate range:
   - lon ∈ [102, 110], lat ∈ [8, 24] → likely WGS84 geographic Vietnam
   - easting 100k–900k, northing 1M–3M → likely VN-2000 UTM-like grid
4. Province name in file metadata (weak signal)

## CRS Wizard UI contract

```typescript
interface CrsWizardProps {
  layerId: string;
  candidates: CrsDetectionResult["candidates"];
  onConfirm: (assignment: CrsAssignment) => void;
  onCancel: () => void;
}
```

Blocks layer display on map until `onConfirm` when `requiresWizard === true`.

## Events

- `crs.wizardOpened` `{ layerId }`
- `crs.assigned` `{ layerId, assignment }`
