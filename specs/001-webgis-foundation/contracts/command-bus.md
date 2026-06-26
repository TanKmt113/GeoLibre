# Contract: Command Bus

**Package**: `@survey/core/commands`  
**Version**: 1.0.0 (Phase 1)

## Overview

All user-initiated mutations flow through `CommandBus`. Supports undo/redo with stack limit 100.

## SurveyCommand interface

```typescript
interface SurveyCommand<TPayload = unknown> {
  type: string;                    // namespaced: "layer.delete", "project.rename"
  label: string;                   // i18n key or resolved string for undo menu
  payload: TPayload;
  execute(ctx: CommandContext): void | Promise<void>;
  undo(ctx: CommandContext): void | Promise<void>;
}
```

## CommandContext

```typescript
interface CommandContext {
  project: ProjectStoreApi;
  app: AppStoreApi;
  bus: EventBus<SurveyEventMap>;
  workers: WorkerManager;
}
```

## CommandBus API

| Method | Signature | Behavior |
|--------|-----------|----------|
| `execute` | `(command: SurveyCommand) => Promise<void>` | Run execute; push to undo; clear redo; emit events |
| `undo` | `() => Promise<void>` | Pop undo; run undo; push to redo |
| `redo` | `() => Promise<void>` | Pop redo; run execute; push to undo |
| `canUndo` | `() => boolean` | — |
| `canRedo` | `() => boolean` | — |

## Built-in commands (Phase 1)

| Type | Payload | Undo strategy |
|------|---------|---------------|
| `layer.add` | `{ layer: LayerNode }` | remove layer |
| `layer.delete` | `{ layerId }` | restore layer snapshot |
| `layer.rename` | `{ layerId, name, prevName }` | restore prevName |
| `layer.reorder` | `{ layerId, prevOrder, parentId }` | restore order/parent |
| `layer.setVisibility` | `{ layerId, visible, prev }` | restore prev |
| `layer.setOpacity` | `{ layerId, opacity, prev }` | restore prev |
| `project.rename` | `{ name, prevName }` | restore prevName |
| `project.updateSettings` | `{ patch, prev }` | restore prev settings |

## Plugin commands

Plugins register via `registerCommand({ type, factory })`. Factory receives payload from toolbar/menu and returns `SurveyCommand`.

## Error handling

- Execute failure: command NOT pushed to undo stack; error toast shown
- Undo failure: log error; stack unchanged; user notified

## Performance contract

- Synchronous command `execute` + state update MUST complete in &lt;50ms (SC-004)
- Async commands (future import) MUST show progress via notification system

## Events emitted

After successful execute:
- Command-specific event (e.g. `layer.removed`)
- Optional generic `command.executed` (internal, not in public event map Phase 1)
