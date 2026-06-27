import { create } from "zustand";

export type RasterAnalysisKind =
  | "rgb"
  | "falseColor"
  | "ndvi"
  | "ndwi"
  | "ndbi"
  | "expression"
  | "stretch";

export interface RasterAnalysisRecipeState {
  id: string;
  sourceLayerId: string;
  kind: RasterAnalysisKind;
  bandMap?: Record<string, number>;
  expression?: string;
  outputLayerId?: string;
}

export interface RasterAnalysisStoreState {
  recipes: Record<string, RasterAnalysisRecipeState>;
  activeRecipeId: string | null;
  contrast: number;
  brightness: number;
  gamma: number;
  transparency: number;
  upsertRecipe: (recipe: RasterAnalysisRecipeState) => void;
  removeRecipe: (id: string) => void;
  setActiveRecipe: (id: string | null) => void;
  setDisplayParams: (params: {
    contrast?: number;
    brightness?: number;
    gamma?: number;
    transparency?: number;
  }) => void;
}

export const useRasterAnalysisStore = create<RasterAnalysisStoreState>()((set) => ({
  recipes: {},
  activeRecipeId: null,
  contrast: 0,
  brightness: 0,
  gamma: 1,
  transparency: 0,

  upsertRecipe: (recipe) =>
    set((s) => ({ recipes: { ...s.recipes, [recipe.id]: recipe } })),
  removeRecipe: (id) =>
    set((s) => {
      const { [id]: _, ...rest } = s.recipes;
      return {
        recipes: rest,
        activeRecipeId: s.activeRecipeId === id ? null : s.activeRecipeId,
      };
    }),
  setActiveRecipe: (activeRecipeId) => set({ activeRecipeId }),
  setDisplayParams: (params) => set((s) => ({ ...s, ...params })),
}));
