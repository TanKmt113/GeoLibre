import {
  Compass,
  createElement,
  Globe,
  Layers,
  Map,
  Moon,
  Mountain,
  Satellite,
  Sparkles,
  Sun,
  Waves,
  type IconNode,
} from "lucide";
import type { BasemapId } from "../basemaps.js";

const ICON_ATTRS = {
  width: 18,
  height: 18,
  stroke: "currentColor",
  "stroke-width": 2,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
} as const;

/** Mount a Lucide icon as an SVGElement (MapLibre IControl has no React). */
export function createLucideIcon(
  icon: IconNode,
  attrs: Record<string, string | number> = {},
): SVGElement {
  const svg = createElement(icon, { ...ICON_ATTRS, ...attrs });
  svg.setAttribute("aria-hidden", "true");
  return svg;
}

/** Trigger button — stacked layers (basemap switcher). */
export function createBasemapTriggerIcon(): SVGElement {
  return createLucideIcon(Layers);
}

/** Compass needle — rotated with map bearing in MapToolsControl. */
export function createCompassIcon(): SVGElement {
  const svg = createLucideIcon(Compass, { width: 22, height: 22 });
  svg.classList.add("survey-map-tools__compass");
  return svg;
}

const BASEMAP_ICON_NODES: Record<BasemapId, IconNode> = {
  openfreemap: Map,
  positron: Sun,
  bright: Sparkles,
  satellite: Satellite,
  topo: Mountain,
  osm: Globe,
  dark: Moon,
  fiord: Waves,
};

export function createBasemapTypeIcon(id: BasemapId, size = 24): SVGElement {
  const node = BASEMAP_ICON_NODES[id] ?? Map;
  return createLucideIcon(node, { width: size, height: size });
}
