# Quickstart: Phase 4 — CAD, COGO & Survey

**Branch**: `004-cad-cogo-survey` | **App**: `apps/geolibre-survey`

## Prerequisites

- Node 22+, npm workspaces installed at repo root
- Phase 3 complete on branch `003-geospatial-processing-engine` (or merged)
- Chrome/Edge recommended (workers + MapLibre)

## Dev commands

```bash
# From repo root
npm install

# Survey app dev server → http://localhost:5174
npm run dev:survey

# Unit tests (cad, cogo, topology, snap, parcel + Phase 1–3)
npm run test:survey

# Production build
npm run build:survey

# E2E (build + preview + Playwright)
CI=1 npm run test:e2e:survey
```

## Sample data

| Path | Use |
|------|-----|
| `sample-data/survey/cad/` | DXF R12/2000/2004/2007 round-trip |
| `sample-data/survey/cogo/` | Traverse, resection, intersection vectors |
| `sample-data/survey/parcel/` | Split/merge/topology fixtures |
| `sample-data/survey/topology/` | Invalid geometry repair seeds |
| `sample-data/survey/vn2000/` | CRS alignment checks |

## Manual smoke test (MVP path)

1. **DXF import**: Add Data → CAD → DXF → `sample-data/survey/cad/mixed-entities-r2000.dxf`  
   Verify CAD layer tree, colors, VN-2000 alignment.

2. **COGO**: Tools → COGO → closed traverse on `sample-data/survey/cogo/closed-traverse.json`  
   Verify closure within 5 mm.

3. **Measure**: Measure toolbar → distance + area on parcel sample  
   Check measurement history panel.

4. **Snap + edit**: Enable endpoint/intersection snap → draw boundary → trim crossing lines.

5. **Parcel**: Select parcel → Split → verify area sum; Undo.

6. **DXF export**: Export wizard → DXF → open in AutoCAD viewer; check extents.

7. **Print**: Print composer → A3 layout → PDF export.

8. **Report**: Generate traverse report → PDF; compare to `sample-data/survey/cogo/reference-traverse-report.pdf`.

9. **DWG stub**: Add Data → DWG → expect adapter-not-configured message (no crash).

## Package map (new)

| Package | Responsibility |
|---------|----------------|
| `@survey/cad` | DXF parse/write, DWG adapter registry |
| `@survey/cogo` | COGO operations |
| `@survey/topology` | JSTS polygon ops |
| `@survey/snap` | Snap index + hit test |
| `@survey/parcel` | Split/merge/adjust |
| `@survey/print` | Layout + PDF |
| `@survey/reports` | Survey report generation |

## Contracts

See `specs/004-cad-cogo-survey/contracts/` for engine interfaces.

## Next step

Run `/speckit.tasks` to generate `tasks.md`, then `/speckit-implement`.
