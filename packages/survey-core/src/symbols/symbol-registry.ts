export interface SurveySymbol {
  id: string;
  name: string;
  category: string;
  glyph?: string;
  svgPath?: string;
  pluginId?: string;
  defaultSizeM: number;
  anchor: [number, number];
}

const builtins: SurveySymbol[] = [
  {
    id: "boundary-stone",
    name: "Boundary stone",
    category: "cadastre",
    glyph: "▲",
    defaultSizeM: 0.8,
    anchor: [0.5, 0.5],
  },
  {
    id: "traverse-pin",
    name: "Traverse pin",
    category: "survey",
    glyph: "●",
    defaultSizeM: 0.6,
    anchor: [0.5, 0.5],
  },
  {
    id: "tree",
    name: "Tree",
    category: "planning",
    glyph: "♣",
    defaultSizeM: 1.2,
    anchor: [0.5, 0.2],
  },
  {
    id: "utility-pole",
    name: "Utility pole",
    category: "engineering",
    glyph: "┼",
    defaultSizeM: 1,
    anchor: [0.5, 1],
  },
];

const pluginSymbols = new Map<string, SurveySymbol>();

export class SymbolRegistry {
  list(): SurveySymbol[] {
    return [...builtins, ...pluginSymbols.values()];
  }

  listByCategory(category: string): SurveySymbol[] {
    return this.list().filter((s) => s.category === category);
  }

  get(id: string): SurveySymbol | undefined {
    return builtins.find((s) => s.id === id) ?? pluginSymbols.get(id);
  }

  registerPluginSymbol(symbol: SurveySymbol): () => void {
    pluginSymbols.set(symbol.id, symbol);
    return () => pluginSymbols.delete(symbol.id);
  }

  registerPluginSymbols(symbols: SurveySymbol[]): () => void {
    const unsubs = symbols.map((s) => this.registerPluginSymbol(s));
    return () => unsubs.forEach((fn) => fn());
  }
}

export const symbolRegistry = new SymbolRegistry();
