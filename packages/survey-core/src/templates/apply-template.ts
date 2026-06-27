import { createDefaultLayer } from "../layer/layer-tree.js";
import type { LayerNode } from "../types/index.js";
import type { ProjectTemplate } from "./builtin-templates.js";

/** Materialize template layer defs into project layer nodes. */
export function layersFromTemplate(template: ProjectTemplate): LayerNode[] {
  return template.layers.map((def, index) => {
    const layer = createDefaultLayer(def.type, def.name, index);
    return {
      ...layer,
      metadata: { ...layer.metadata, ...def.metadata, templateId: template.id },
    };
  });
}
