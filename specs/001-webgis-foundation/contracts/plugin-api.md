# Contract: Plugin API

**Package**: `@survey/plugins`  
**Version**: 1.0.0 (Phase 1)  
**Consumers**: Feature modules, external plugins in `public/plugins/`

## Overview

Plugins extend the surveying GIS shell without modifying core source. Registration occurs at bootstrap via `PluginRegistry`.

## Core interfaces

```typescript
interface SurveyPlugin {
  id: string;           // unique, kebab-case
  name: string;
  version: string;      // semver
  activate(ctx: PluginContext): void | Promise<void>;
  deactivate(ctx: PluginContext): void;
}

interface PluginContext {
  registerModule(module: ModuleRegistration): () => void;
  registerTool(tool: ToolRegistration): () => void;
  registerLayerType(layerType: LayerTypeRegistration): () => void;
  registerSidebar(panel: SidebarRegistration): () => void;
  registerToolbarButton(button: ToolbarButtonRegistration): () => void;
  registerContextMenuItem(item: ContextMenuRegistration): () => void;
  registerCommand(command: CommandRegistration): () => void;
  bus: EventBus<SurveyEventMap>;
  commands: CommandBus;
}
```

## Registration contracts

### ModuleRegistration

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `init` | `() => void` | yes |

### ToolRegistration

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `label` | `string` | yes |
| `icon` | `string` | no |
| `onActivate` | `() => void` | yes |
| `onDeactivate` | `() => void` | no |

### LayerTypeRegistration

| Field | Type | Required |
|-------|------|----------|
| `type` | `string` | yes |
| `label` | `string` | yes |
| `createDefault` | `() => LayerNode` | yes |

### SidebarRegistration

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `title` | `string` | yes |
| `component` | `React.ComponentType` | yes |
| `defaultZone` | `"left" \| "right"` | yes |

### ToolbarButtonRegistration

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `group` | `string` | yes |
| `label` | `string` | yes |
| `onClick` | `() => void` | yes |
| `order` | `number` | no |

### ContextMenuRegistration

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `context` | `"map" \| "layer" \| "toolbar"` | yes |
| `label` | `string` | yes |
| `when` | `(ctx: MenuContext) => boolean` | no |
| `onSelect` | `(ctx: MenuContext) => void` | yes |

### CommandRegistration

| Field | Type | Required |
|-------|------|----------|
| `type` | `string` | yes |
| `factory` | `(payload: unknown) => SurveyCommand` | yes |

## Lifecycle

1. `PluginRegistry.load(plugins)` — sync or async import
2. For each plugin: `activate(ctx)` — failures logged, app continues (spec edge case)
3. On unload/HMR: `deactivate(ctx)` then unregister all contributions

## Reference plugin

`apps/geolibre-survey/src/plugins/hello-survey/` MUST register at least one of each contribution type for integration test SC-006.

## Versioning

- Breaking changes increment major version of `@survey/plugins`
- Plugins declare compatible host range in optional `engines.survey` field (future)
