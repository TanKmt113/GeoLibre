# Data Model: 3D Terrain, LiDAR, COG & Photogrammetry Platform (Phase 5)

**Branch**: `005-3d-terrain-lidar` | **Date**: 2026-06-26  
**Extends**: `specs/004-cad-cogo-survey/data-model.md`

## Schema version

- **Previous**: `1.3.0` (Phase 4)
- **Current**: `1.4.0`
- **Storage key prefix**: unchanged `geolibre-survey:v1:` (version inside JSON)

---

## Migration 1.3.0 → 1.4.0

| Change | Action |
|--------|--------|
| `ProjectSettings` | Add `sceneConfig`, `cacheBudgetMb`, `defaultViewMode` |
| `LayerMetadata` | Add `layer3d?: Layer3DMetadata` |
| `LayerType` | Extend with `pointcloud`, `terrain`, `cog-raster`, `photogrammetry` |
| `WorkerType` | Add `lidar`, `raster`, `terrain`, `terrain-analysis` |
| `SurveyMeasurement.type` | Extend with 3D types: `height`, `volume`, `cut`, `fill`, `crossSection3d` |
| New stores (Zustand) | `scene-store`, `lidar-store`, `terrain-store`, `raster-analysis-store` |
| `processingJobSummaries` | Extend `jobType` with `lidar-import`, `viewshed`, `raster-calc`, `volume` |
| Replace stubs | `PointCloudLayerStub` → `LidarEngine`; `RasterServiceStub` → `RasterEngine`; `TerrainMeshStub` → `TerrainEngine` |

---

## Entity: SceneConfig

Persisted in `ProjectSettings.sceneConfig`.

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `viewMode` | `"2d" \| "2.5d" \| "3d"` | yes | default `2d` |
| `projection` | `"perspective" \| "orthographic"` | yes | default `perspective` |
| `lightingEnabled` | `boolean` | yes | default true |
| `fogEnabled` | `boolean` | yes | default false |
| `fogDensity` | `number` | no | 0–1 |
| `bookmarks` | `CameraBookmark[]` | no | max 50 |
| `activeBookmarkId` | `string` | no | FK bookmark |

### CameraBookmark

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `name` | `string` | yes |
| `center` | `[number, number]` | yes |
| `zoom` | `number` | yes |
| `bearing` | `number` | yes |
| `pitch` | `number` | yes |
| `projection` | `"perspective" \| "orthographic"` | no |

---

## Entity: Layer3DMetadata

Extends GIS layer record for 3D-capable layers.

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `renderMode` | `"maplibre" \| "deck" \| "hybrid"` | yes | |
| `deckLayerId` | `string` | no | Plugin layer type id |
| `lodBias` | `number` | no | -1 to 1, default 0 |
| `elevationOffset` | `number` | no | meters |
| `clippingBox` | `BBox3D` | no | |
| `sectionBox` | `BBox3D` | no | |
| `colorMode` | `PointColorMode` | no | point clouds |
| `pointSize` | `number` | no | pixels |
| `edlEnabled` | `boolean` | no | default false |
| `opacity3d` | `number` | no | 0–1 |

### BBox3D

`{ minX, minY, minZ, maxX, maxY, maxZ }` in layer CRS or WGS84 per layer policy.

### PointColorMode

`"classification" | "elevation" | "intensity" | "rgb" | "return" | "single"`

---

## Entity: PointCloudDataset

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `id` | `string` | yes | UUID |
| `layerId` | `string` | yes | FK layer |
| `sourceUri` | `string` | yes | file path or URL |
| `format` | `"las" \| "laz" \| "copc" \| "ept"` | yes | |
| `crs` | `string` | yes | EPSG or proj4 |
| `bounds` | `BBox3D` | yes | |
| `pointCount` | `number` | no | estimated or exact |
| `attributes` | `PointAttributeFlags` | yes | |
| `statistics` | `PointCloudStatistics` | no | |
| `octreeRoot` | `string` | no | cache key |
| `status` | `JobStatus` | yes | |

### PointAttributeFlags

| Field | Type |
|-------|------|
| `classification` | `boolean` |
| `intensity` | `boolean` |
| `rgb` | `boolean` |
| `gpsTime` | `boolean` |
| `returnNumber` | `boolean` |
| `scanAngle` | `boolean` |

### PointCloudStatistics

| Field | Type |
|-------|------|
| `densityPerM2` | `number` |
| `elevationMin` | `number` |
| `elevationMax` | `number` |
| `classificationHistogram` | `Record<number, number>` |

---

## Entity: PointCloudNode (runtime)

| Field | Type | Required |
|-------|------|----------|
| `key` | `string` | yes |
| `bounds` | `BBox3D` | yes |
| `lodLevel` | `number` | yes |
| `pointCount` | `number` | yes |
| `loadState` | `"idle" \| "loading" \| "ready" \| "error"` | yes |
| `gpuBufferId` | `string` | no |

---

## Entity: TerrainModel

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `layerId` | `string` | yes |
| `kind` | `"dem" \| "dtm" \| "dsm"` | yes |
| `sourceUri` | `string` | yes |
| `crs` | `string` | yes |
| `resolution` | `number` | yes | meters per cell |
| `verticalUnit` | `string` | yes | default `m` |
| `bounds` | `BBox` | yes |
| `noData` | `number` | no |
| `derivative` | `"none" \| "hillshade" \| "slope" \| "aspect" \| "contour"` | no |
| `contourInterval` | `number` | no | meters |

---

## Entity: COGSource

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `layerId` | `string` | yes |
| `uri` | `string` | yes |
| `bandCount` | `number` | yes |
| `bands` | `RasterBandMeta[]` | yes |
| `tileSize` | `number` | yes | default 256 |
| `overviewLevels` | `number[]` | no |
| `noData` | `number \| number[]` | no |
| `compression` | `string` | no |
| `isBigTiff` | `boolean` | no |

### RasterBandMeta

| Field | Type |
|-------|------|
| `index` | `number` |
| `dataType` | `string` |
| `min` | `number` |
| `max` | `number` |

---

## Entity: RasterAnalysisRecipe

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `sourceLayerId` | `string` | yes |
| `kind` | `"rgb" \| "falseColor" \| "ndvi" \| "ndwi" \| "ndbi" \| "expression" \| "stretch"` | yes |
| `bandMap` | `Record<string, number>` | no |
| `expression` | `string` | no | sandboxed |
| `stretch` | `StretchParams` | no |
| `outputLayerId` | `string` | no |

### StretchParams

`{ min, max, gamma, brightness, contrast }`

---

## Entity: PhotogrammetryMission

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `layerId` | `string` | yes |
| `flightLines` | `GeoJSON.FeatureCollection` | no |
| `cameraStations` | `CameraStation[]` | no |
| `gcps` | `GeoJSON.FeatureCollection` | no |
| `tiePoints` | `GeoJSON.FeatureCollection` | no |
| `footprints` | `GeoJSON.FeatureCollection` | no |
| `missionBoundary` | `GeoJSON.Polygon` | no |
| `statistics` | `FlightStatistics` | no |

### CameraStation

| Field | Type |
|-------|------|
| `id` | `string` |
| `position` | `[number, number, number]` |
| `orientation` | `{ omega, phi, kappa }` or quaternion |
| `photoId` | `string` |

---

## Entity: TileRequest

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `layerId` | `string` | yes |
| `tileKey` | `string` | yes | z/x/y or custom |
| `priority` | `number` | yes | higher first |
| `status` | `"queued" \| "loading" \| "ready" \| "error" \| "cancelled"` | yes |
| `byteSize` | `number` | no |
| `cacheKey` | `string` | yes |
| `retries` | `number` | no |

---

## Entity: CacheEntry

| Field | Type | Required |
|-------|------|----------|
| `key` | `string` | yes |
| `resourceType` | `"tile" \| "raster" \| "pointcloud" \| "geometry" \| "dem"` | yes |
| `sizeBytes` | `number` | yes |
| `tier` | `"memory" \| "disk"` | yes |
| `lastAccess` | `number` | yes | epoch ms |
| `evictionPriority` | `number` | yes |

---

## Entity: Measurement3D

Extends `SurveyMeasurement` from Phase 4.

| Field | Type | Required |
|-------|------|----------|
| `surfaceLayerId` | `string` | no |
| `horizontal` | `number` | no |
| `vertical` | `number` | no |
| `slopeDistance` | `number` | no |
| `cutVolume` | `number` | no |
| `fillVolume` | `number` | no |
| `samples` | `ProfileSample[]` | no |

---

## Entity: TerrainAnalysisJob

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `type` | `"viewshed" \| "los" \| "watershed" \| "flow" \| "slope" \| "aspect"` | yes |
| `terrainLayerId` | `string` | yes |
| `parameters` | `Record<string, unknown>` | yes |
| `progress` | `number` | yes | 0–100 |
| `status` | `JobStatus` | yes |
| `resultLayerId` | `string` | no |
| `cancelToken` | `string` | no |

---

## Entity: GpuResourceHandle (runtime)

| Field | Type |
|-------|------|
| `id` | `string` |
| `kind` | `"buffer" \| "texture"` |
| `sizeBytes` | `number` |
| `lastUsed` | `number` |
| `ownerLayerId` | `string` |

---

## Entity: ExportJob3D

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `format` | `"geotiff" \| "png" \| "jpeg" \| "pdf" \| "las-stub" \| "profile"` | yes |
| `scope` | `"viewport" \| "layer" \| "selection"` | yes |
| `includeLegend` | `boolean` | no |
| `outputPath` | `string` | no |

---

## State transitions

### PointCloudDataset.status

`pending` → `parsing` → `indexing` → `ready` | `error` | `cancelled`

### TileRequest.status

`queued` → `loading` → `ready` | `error` | `cancelled` (may return to `queued` on retry)

### TerrainAnalysisJob.status

`pending` → `running` → `completed` | `error` | `cancelled`

### Scene viewMode

User toggle: `2d` ↔ `2.5d` ↔ `3d` — preserves `Layer3DMetadata` and camera bookmarks; deck overlay mounted only in `3d` (and optionally `2.5d` for point clouds).

---

## Relationships

```text
Project
 ├── SceneConfig (1:1 settings)
 ├── Layer[] 
 │    └── Layer3DMetadata (0:1)
 ├── PointCloudDataset[] (via pointcloud layers)
 ├── TerrainModel[] (via terrain layers)
 ├── COGSource[] (via cog-raster layers)
 └── PhotogrammetryMission[] (via photogrammetry layers)

TileScheduler
 ├── TileRequest[] (per layer)
 └── CacheEntry[] (via @survey/cache)

Measurement3D[] → session store (extends Phase 4 measurement store)
```
