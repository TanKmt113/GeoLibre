import type { EventBus } from "../events/event-bus.js";
import type { SurveyEventMap } from "../events/types.js";

export interface CommandContext {
  /** Apply layer/project mutations — injected by host. */
  applyMutation: (fn: () => void) => void;
  bus: EventBus<SurveyEventMap>;
}

export interface SurveyCommand<TPayload = unknown> {
  type: string;
  label: string;
  payload: TPayload;
  execute(ctx: CommandContext): void | Promise<void>;
  undo(ctx: CommandContext): void | Promise<void>;
}

interface HistoryEntry {
  command: SurveyCommand;
  inverse: SurveyCommand;
}

const MAX_STACK = 100;

/**
 * Command bus: all user mutations flow here for undo/redo support.
 */
export class CommandBus {
  private undoStack: HistoryEntry[] = [];
  private redoStack: HistoryEntry[] = [];
  private inverseFactories = new Map<
    string,
    (cmd: SurveyCommand) => SurveyCommand
  >();

  constructor(
    private ctx: CommandContext,
    private onStacksChange?: () => void,
  ) {}

  registerInverseFactory(
    type: string,
    factory: (cmd: SurveyCommand) => SurveyCommand,
  ): void {
    this.inverseFactories.set(type, factory);
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  async execute(command: SurveyCommand): Promise<void> {
    const start = performance.now();
    await command.execute(this.ctx);
    if (performance.now() - start > 50) {
      // Performance guard — log when UI thread work exceeds budget.
      this.ctx.bus.publish("worker.progress" as never, {
        jobId: "command",
        percent: 100,
        stage: `slow:${command.type}`,
      } as never);
    }

    const factory = this.inverseFactories.get(command.type);
    const inverse = factory?.(command) ?? {
      ...command,
      label: `Undo: ${command.label}`,
      execute: command.undo,
      undo: command.execute,
    };

    this.undoStack.push({ command, inverse });
    if (this.undoStack.length > MAX_STACK) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    this.onStacksChange?.();
  }

  async undo(): Promise<void> {
    const entry = this.undoStack.pop();
    if (!entry) return;
    await entry.inverse.execute(this.ctx);
    this.redoStack.push(entry);
    this.onStacksChange?.();
  }

  async redo(): Promise<void> {
    const entry = this.redoStack.pop();
    if (!entry) return;
    await entry.command.execute(this.ctx);
    this.undoStack.push(entry);
    this.onStacksChange?.();
  }
}
