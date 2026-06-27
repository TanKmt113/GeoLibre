import type { CommandBus, EventBus, SurveyEventMap, ImporterRegistration } from "@survey/core";
import type { ComponentType, ReactNode } from "react";

export interface ReportTemplateRegistration {
  id: string;
  label: string;
  type: string;
  render: (
    request: { type: string; format: string; layerIds?: string[] },
    data: { title: string; columns: string[]; rows: Record<string, unknown>[] },
  ) => Promise<Blob>;
}

export interface SymbolRegistration {
  id: string;
  label: string;
  category: string;
  glyph?: string;
  svgPath?: string;
  pluginId?: string;
  defaultSizeM?: number;
  anchor?: [number, number];
}

/** plugin.json extension — load external DWG backends (Phase 4+). */
export interface DwgAdapterManifestEntry {
  id: string;
  module: string;
  label?: string;
}

export interface SurveyPluginManifest {
  id: string;
  name: string;
  version: string;
  entry?: string;
  dwgAdapters?: DwgAdapterManifestEntry[];
}

export interface DwgAdapterRegistration {
  id: string;
  label: string;
  module: string;
  pluginId: string;
}

export interface PluginContext {
  registerModule: (module: ModuleRegistration) => () => void;
  registerTool: (tool: ToolRegistration) => () => void;
  registerLayerType: (layerType: LayerTypeRegistration) => () => void;
  registerSidebar: (panel: SidebarRegistration) => () => void;
  registerToolbarButton: (button: ToolbarButtonRegistration) => () => void;
  registerContextMenuItem: (item: ContextMenuRegistration) => () => void;
  registerCommand: (command: CommandRegistration) => () => void;
  registerImporter: (importer: ImporterRegistration) => () => void;
  registerReportTemplate: (template: ReportTemplateRegistration) => () => void;
  registerSymbol: (symbol: SymbolRegistration) => () => void;
  registerDwgAdapter: (entry: DwgAdapterRegistration) => () => void;
  bus: EventBus<SurveyEventMap>;
  commands: CommandBus;
}

export interface SurveyPlugin {
  id: string;
  name: string;
  version: string;
  activate: (ctx: PluginContext) => void | Promise<void>;
  deactivate: (ctx: PluginContext) => void;
}

export interface ModuleRegistration {
  id: string;
  init: () => void;
}

export interface ToolRegistration {
  id: string;
  label: string;
  icon?: string;
  onActivate: () => void;
  onDeactivate?: () => void;
}

export interface LayerTypeRegistration {
  type: string;
  label: string;
  createDefault: () => unknown;
}

export interface SidebarRegistration {
  id: string;
  title: string;
  component: ComponentType;
  defaultZone: "left" | "right";
}

export interface ToolbarButtonRegistration {
  id: string;
  group: string;
  label: string;
  onClick: () => void;
  order?: number;
}

export interface ContextMenuRegistration {
  id: string;
  context: "map" | "layer" | "toolbar";
  label: string;
  when?: (ctx: { layerId?: string }) => boolean;
  onSelect: (ctx: { layerId?: string }) => void;
}

export interface CommandRegistration {
  type: string;
  factory: (payload: unknown) => import("@survey/core").SurveyCommand;
}

export interface PluginContributions {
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
}
