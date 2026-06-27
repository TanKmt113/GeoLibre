import type { LayerType } from "../types/index.js";

export type TemplateCategory =
  | "survey"
  | "cadastre"
  | "planning"
  | "engineering"
  | "construction"
  | "custom";

export interface TemplateLayerDef {
  type: LayerType;
  name: string;
  metadata?: Record<string, unknown>;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  crs: string;
  layers: TemplateLayerDef[];
  styles?: Record<string, unknown>;
  builtin: boolean;
}

export const BUILTIN_TEMPLATES: ProjectTemplate[] = [
  {
    id: "cadastre-vn",
    name: "Cadastre (VN-2000)",
    category: "cadastre",
    crs: "vn2000-ha-noi-3",
    builtin: true,
    layers: [
      { type: "vector", name: "Parcels", metadata: { geometryType: "Polygon" } },
      { type: "vector", name: "Boundary points", metadata: { geometryType: "Point" } },
      { type: "vector", name: "Annotations", metadata: { geometryType: "LineString" } },
    ],
  },
  {
    id: "planning",
    name: "Urban planning",
    category: "planning",
    crs: "vn2000-ha-noi-3",
    builtin: true,
    layers: [
      { type: "vector", name: "Land use zones", metadata: { geometryType: "Polygon" } },
      { type: "vector", name: "Road centerlines", metadata: { geometryType: "LineString" } },
      { type: "raster", name: "Orthophoto" },
    ],
  },
  {
    id: "engineering",
    name: "Engineering survey",
    category: "engineering",
    crs: "vn2000-ha-noi-3",
    builtin: true,
    layers: [
      { type: "vector", name: "Control points", metadata: { geometryType: "Point" } },
      { type: "vector", name: "Breaklines", metadata: { geometryType: "LineString" } },
      { type: "vector", name: "Contours", metadata: { geometryType: "LineString" } },
    ],
  },
];

export function getBuiltinTemplate(id: string): ProjectTemplate | undefined {
  return BUILTIN_TEMPLATES.find((t) => t.id === id);
}
