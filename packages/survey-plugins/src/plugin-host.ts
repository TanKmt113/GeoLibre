import type { SurveySymbol } from "@survey/core";
import { symbolRegistry } from "@survey/core";
import type { PluginRegistry } from "./plugin-registry.js";
import type { SymbolRegistration } from "./types.js";

/** Register plugin symbol contributions into the global symbol registry. */
export function registerPluginSymbols(
  registry: PluginRegistry,
  symbols: SymbolRegistration[],
): () => void {
  const mapped: SurveySymbol[] = symbols.map((s) => ({
    id: s.id,
    name: s.label,
    category: s.category,
    glyph: s.glyph,
    svgPath: s.svgPath,
    pluginId: s.pluginId,
    defaultSizeM: s.defaultSizeM ?? 1,
    anchor: s.anchor ?? [0.5, 0.5],
  }));
  return symbolRegistry.registerPluginSymbols(mapped);
}

/** Sync all plugin-registered symbols from the plugin registry. */
export function syncPluginSymbolsFromRegistry(registry: PluginRegistry): () => void {
  const symbols = registry.getContributions().symbols;
  return registerPluginSymbols(registry, symbols);
}
