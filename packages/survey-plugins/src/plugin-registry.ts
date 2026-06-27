import type { CommandBus, EventBus, ImporterRegistration, SurveyEventMap } from "@survey/core";
import type {
  CommandRegistration,
  ContextMenuRegistration,
  LayerTypeRegistration,
  ModuleRegistration,
  PluginContext,
  ReportTemplateRegistration,
  SymbolRegistration,
  SidebarRegistration,
  SurveyPlugin,
  ToolbarButtonRegistration,
  ToolRegistration,
  DwgAdapterRegistration,
} from "./types.js";

type Unsub = () => void;

export class PluginRegistry {
  private plugins = new Map<string, SurveyPlugin>();
  private contributions: {
    modules: ModuleRegistration[];
    tools: ToolRegistration[];
    layerTypes: LayerTypeRegistration[];
    sidebarPanels: SidebarRegistration[];
    toolbarButtons: ToolbarButtonRegistration[];
    contextMenuItems: ContextMenuRegistration[];
    commands: CommandRegistration[];
    importers: ImporterRegistration[];
    reportTemplates: ReportTemplateRegistration[];
    symbols: SymbolRegistration[];
    dwgAdapters: DwgAdapterRegistration[];
  } = {
    modules: [],
    tools: [],
    layerTypes: [],
    sidebarPanels: [],
    toolbarButtons: [],
    contextMenuItems: [],
    commands: [],
    importers: [],
    reportTemplates: [],
    symbols: [],
    dwgAdapters: [],
  };
  private unsubs = new Map<string, Unsub[]>();
  private listeners = new Set<() => void>();

  constructor(
    private bus: EventBus<SurveyEventMap>,
    private commands: CommandBus,
  ) {}

  subscribe(listener: () => void): Unsub {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getContributions() {
    return { ...this.contributions };
  }

  async load(plugins: SurveyPlugin[]): Promise<void> {
    for (const plugin of plugins) {
      await this.activate(plugin);
    }
  }

  async activate(plugin: SurveyPlugin): Promise<void> {
    if (this.plugins.has(plugin.id)) return;
    const ctx = this.createContext(plugin.id);
    try {
      await plugin.activate(ctx);
      this.plugins.set(plugin.id, plugin);
      this.notify();
    } catch (e) {
      console.error(`Plugin ${plugin.id} failed to activate`, e);
    }
  }

  deactivate(pluginId: string): void {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) return;
    const ctx = this.createContext(pluginId);
    plugin.deactivate(ctx);
    for (const unsub of this.unsubs.get(pluginId) ?? []) unsub();
    this.unsubs.delete(pluginId);
    this.plugins.delete(pluginId);
    this.notify();
  }

  private createContext(pluginId: string): PluginContext {
    const track = (unsub: Unsub) => {
      const list = this.unsubs.get(pluginId) ?? [];
      list.push(unsub);
      this.unsubs.set(pluginId, list);
    };

    return {
      bus: this.bus,
      commands: this.commands,
      registerModule: (m) => {
        this.contributions.modules.push(m);
        track(() => {
          this.contributions.modules = this.contributions.modules.filter(
            (x) => x.id !== m.id,
          );
        });
        this.notify();
        return () => track(() => {})();
      },
      registerTool: (t) => {
        this.contributions.tools.push(t);
        this.notify();
        return () => {
          this.contributions.tools = this.contributions.tools.filter(
            (x) => x.id !== t.id,
          );
        };
      },
      registerLayerType: (lt) => {
        this.contributions.layerTypes.push(lt);
        this.notify();
        return () => {
          this.contributions.layerTypes =
            this.contributions.layerTypes.filter((x) => x.type !== lt.type);
        };
      },
      registerSidebar: (p) => {
        this.contributions.sidebarPanels.push(p);
        this.notify();
        return () => {
          this.contributions.sidebarPanels =
            this.contributions.sidebarPanels.filter((x) => x.id !== p.id);
        };
      },
      registerToolbarButton: (b) => {
        this.contributions.toolbarButtons.push(b);
        this.notify();
        return () => {
          this.contributions.toolbarButtons =
            this.contributions.toolbarButtons.filter((x) => x.id !== b.id);
        };
      },
      registerContextMenuItem: (c) => {
        this.contributions.contextMenuItems.push(c);
        this.notify();
        return () => {
          this.contributions.contextMenuItems =
            this.contributions.contextMenuItems.filter((x) => x.id !== c.id);
        };
      },
      registerCommand: (c) => {
        this.contributions.commands.push(c);
        this.commands.registerInverseFactory(c.type, (cmd) =>
          c.factory({ ...(cmd.payload as object), undo: true }),
        );
        this.notify();
        return () => {
          this.contributions.commands = this.contributions.commands.filter(
            (x) => x.type !== c.type,
          );
        };
      },
      registerImporter: (imp) => {
        this.contributions.importers.push(imp);
        this.notify();
        return () => {
          this.contributions.importers = this.contributions.importers.filter(
            (x) => x.id !== imp.id,
          );
        };
      },
      registerReportTemplate: (template) => {
        this.contributions.reportTemplates.push(template);
        this.notify();
        return () => {
          this.contributions.reportTemplates =
            this.contributions.reportTemplates.filter((x) => x.id !== template.id);
        };
      },
      registerSymbol: (symbol) => {
        this.contributions.symbols.push(symbol);
        this.notify();
        return () => {
          this.contributions.symbols = this.contributions.symbols.filter(
            (x) => x.id !== symbol.id,
          );
        };
      },
      registerDwgAdapter: (entry) => {
        this.contributions.dwgAdapters.push(entry);
        this.notify();
        return () => {
          this.contributions.dwgAdapters =
            this.contributions.dwgAdapters.filter((x) => x.id !== entry.id);
        };
      },
    };
  }

  private notify(): void {
    for (const l of this.listeners) l();
  }
}
