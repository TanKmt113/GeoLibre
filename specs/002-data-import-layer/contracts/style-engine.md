# Contract: Style Engine

**Package**: `@survey/import` (module `styles/`)  
**Version**: 1.0.0 (Phase 2)

## StyleResolver

```typescript
class StyleResolver {
  /** Default style for new layer based on geometry type. */
  createDefault(geometryType: GeometryType, layerIndex: number): StyleDefinition;

  /** Convert StyleDefinition → MapLibre layer spec array. */
  toMapLibreLayers(layerId: string, style: StyleDefinition): maplibregl.LayerSpecification[];

  /** Patch style with user overrides. */
  applyPatch(style: StyleDefinition, patch: Partial<StyleDefinition>): StyleDefinition;
}
```

## Default color palette

12 colors cycling by `layerIndex % 12`:

```
#1f77b4, #ff7f0e, #2ca02c, #d62728, #9467bd, #8c564b,
#e377c2, #7f7f7f, #bcbd22, #17becf, #aec7e8, #ffbb78
```

## Geometry defaults

| Type | Defaults |
|------|----------|
| Point | circle, radius 6, fill opacity 0.9 |
| Line | width 2, line opacity 0.9 |
| Polygon | fill opacity 0.4, stroke width 1.5 |

## Label defaults

- Disabled by default
- When enabled: first string property alphabetically, font size 12, halo white

## Storage

Style persisted on `LayerNode.metadata.style` in project JSON (schema 1.1.0).

## Out of scope

- Rule-based thematic classes
- Data-driven expressions beyond single-dataset defaults
- Style import/export files
