# Quickstart: Phase 5 — 3D Terrain, LiDAR, COG & Photogrammetry

**Branch**: `005-3d-terrain-lidar` | **App**: `apps/geolibre-survey`

## Prerequisites

- Node 22+, npm workspaces installed at repo root
- Phase 4 complete on branch `004-cad-cogo-survey` (or merged to main)
- Chrome/Edge recommended (WebGL2 + workers)
- 16 GB RAM recommended for LiDAR + COG smoke tests

## Dev commands

```bash
# From repo root
npm install

# Survey app dev server → http://localhost:5174
npm run dev:survey

# Unit tests (scene, lidar, terrain, raster + Phase 1–4)
npm run test:survey

# Production build
npm run build:survey

# E2E (build + preview + Playwright)
CI=1 npm run test:e2e:survey
```

## Sample data

| Path | Use |
|------|-----|
| `sample-data/survey/lidar/` | Small LAS/LAZ fixtures, COPC manifest |
| `sample-data/survey/raster/` | COG tiles, multispectral snippets |
| `sample-data/survey/terrain/` | DEM GeoTIFF, reference elevation profiles |
| `sample-data/survey/photogrammetry/` | Flight lines, camera stations, footprints |
| Public COPC (manual) | `https://s3.amazonaws.com/hobu-lidar/autzen-classified.copc.laz` |

## Manual smoke test (MVP path)

1. **2D → 3D**: Open project → Scene toolbar → switch **3D** → verify vector layers still visible.

2. **COG layer**: Add Data → COG → `sample-data/survey/raster/` sample → pan/zoom; check tile progressive load in devtools tile inspector.

3. **Terrain DEM**: Add Data → Terrain → `sample-data/survey/terrain/` DEM → enable hillshade → click elevation query.

4. **LiDAR**: Add Data → LiDAR → small `.las` or COPC URL → color by classification → orbit scene.

5. **3D measure**: Analysis → 3D Measure → distance between two picked points → check history panel.

6. **Raster analysis**: Select COG layer → Raster panel → NDVI (if bands available) → adjust stretch.

7. **Camera bookmark**: Save view → switch to 2D → restore bookmark.

8. **Export**: Export viewport PNG + terrain profile PDF.

9. **Regression**: Run COGO + DXF import smoke from Phase 4 quickstart (SC-010).

## SC-010 regression gate

Phase 1–4 survey features must remain green after Phase 5 work:

```bash
npm run test:survey    # 83+ unit tests including scene, raster, lidar, terrain, measure3d, tiles
npm run build:survey   # production bundle
CI=1 npm run test:e2e:survey  # foundation + cad-cogo + 3d-terrain-lidar Playwright specs
```

Last verified: `npm run test:survey` passes with Phase 5 packages wired in root workspaces (`package.json` `workspaces` includes `packages/survey-*`).

## Key packages

| Package | Role |
|---------|------|
| `@survey/scene` | 2D/2.5D/3D mode, camera, bookmarks |
| `@survey/lidar` | LAS/LAZ/COPC/EPT parse, octree |
| `@survey/terrain` | DEM, derivatives, analysis |
| `@survey/raster` | COG reader, raster analysis |
| `@survey/tiles` | Tile scheduler, loader |
| `@survey/cache` | Memory + IndexedDB LRU |
| `@survey/gpu` | GPU pools, FPS monitor |
| `@survey/measure3d` | 3D measurement, volume |
| `@survey/map` | deck.gl overlay, 3D sync |

## Contracts

See `specs/005-3d-terrain-lidar/contracts/` for engine interfaces before implementation.

## Troubleshooting

| Issue | Check |
|-------|-------|
| COG CORS error | Host must send `Accept-Ranges`; use local file or CORS-enabled URL |
| LiDAR OOM | Use COPC/EPT stream; reduce LOD bias in 3D layer manager |
| Blank 3D view | Confirm view mode is 3D; deck overlay mounted (devtools GPU panel) |
| Slow viewshed | DEM size; cancel and reduce extent in terrain analysis panel |
