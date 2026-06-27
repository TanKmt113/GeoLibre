# Contract: 3D Layer Manager & Analysis Workspace

**App**: `apps/geolibre-survey/src/modules/analysis/`

## Layer3DManagerPanel

UI contract for per-layer controls:

| Control | Applies to |
|---------|------------|
| visibility, opacity | all 3D layers |
| LOD bias | point cloud, terrain mesh |
| color mode, point size, EDL | point cloud |
| clipping box, section box | point cloud, terrain |
| elevation offset | terrain |
| derivative mode | terrain |
| band composite / stretch | COG raster |

## AnalysisWorkspaceHost

Dock panels (non-modal `mapMode` dialogs where map interaction required):

- `lidar-panel` — statistics, color mode, clipping
- `raster-panel` — band combo, indices, histogram
- `terrain-panel` — derivative, contour interval
- `profile-panel` — terrain/LiDAR profile chart
- `section-panel` — section box slice
- `volume-panel` — cut/fill parameters
- `measure3d-panel` — extends Phase 4 measure UI

## FR mapping

FR-034–FR-035
