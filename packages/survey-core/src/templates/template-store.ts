import { STORAGE_PREFIX } from "../types/index.js";
import type { ProjectTemplate } from "./builtin-templates.js";
import { BUILTIN_TEMPLATES } from "./builtin-templates.js";

const CUSTOM_KEY = `${STORAGE_PREFIX}templates:custom`;

export function listAllTemplates(): ProjectTemplate[] {
  return [...BUILTIN_TEMPLATES, ...loadCustomTemplates()];
}

export function loadCustomTemplates(): ProjectTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    return raw ? (JSON.parse(raw) as ProjectTemplate[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplate(template: ProjectTemplate): void {
  const custom = loadCustomTemplates().filter((t) => t.id !== template.id);
  custom.push({ ...template, builtin: false, category: "custom" });
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
}

export function deleteCustomTemplate(id: string): void {
  const custom = loadCustomTemplates().filter((t) => t.id !== id);
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
}

export function snapshotTemplateFromProject(input: {
  name: string;
  crs: string;
  layers: Array<{ type: string; name: string; metadata?: Record<string, unknown> }>;
}): ProjectTemplate {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    category: "custom",
    crs: input.crs,
    builtin: false,
    layers: input.layers.map((l) => ({
      type: l.type as ProjectTemplate["layers"][number]["type"],
      name: l.name,
      metadata: l.metadata,
    })),
  };
}
