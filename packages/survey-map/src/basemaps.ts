import type { StyleSpecification } from "maplibre-gl";

/** Vector style URLs (MapLibre JSON). */
export const BASEMAP_STYLES = {
  openfreemap: "https://tiles.openfreemap.org/styles/liberty",
  positron: "https://tiles.openfreemap.org/styles/positron",
  bright: "https://tiles.openfreemap.org/styles/bright",
  dark: "https://tiles.openfreemap.org/styles/dark",
  fiord: "https://tiles.openfreemap.org/styles/fiord",
  cartoLight: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  cartoDark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
} as const;

export type BasemapId =
  | keyof typeof BASEMAP_STYLES
  | "satellite"
  | "topo"
  | "osm";

export interface BasemapPreset {
  id: BasemapId;
  /** i18n key under basemap.* */
  labelKey: string;
  preview: string;
}

function rasterStyle(
  sourceId: string,
  tiles: string[],
  attribution: string,
  maxZoom = 19,
): StyleSpecification {
  return {
    version: 8,
    sources: {
      [sourceId]: { type: "raster", tiles, tileSize: 256, attribution, maxzoom: maxZoom },
    },
    layers: [{ id: `${sourceId}-layer`, type: "raster", source: sourceId }],
  };
}

const RASTER_STYLES: Record<"satellite" | "topo" | "osm", StyleSpecification> = {
  satellite: rasterStyle(
    "esri-imagery",
    [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    ],
    "© Esri, Maxar, Earthstar Geographics",
  ),
  topo: rasterStyle(
    "opentopomap",
    ["https://a.tile.opentopomap.org/{z}/{x}/{y}.png"],
    "© OpenTopoMap (CC-BY-SA)",
    17,
  ),
  osm: rasterStyle(
    "osm",
    ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
    "© OpenStreetMap contributors",
    19,
  ),
};

function svgPreview(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Thumbnail + metadata for the basemap picker UI. */
export const BASEMAP_PRESETS: BasemapPreset[] = [
  {
    id: "openfreemap",
    labelKey: "basemap.street",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#e8eef4" width="80" height="80"/><path d="M0 50h80M20 0v80M55 0v80" stroke="#c5d0de" stroke-width="2"/><path d="M10 62 L35 28 L60 48 L75 18" fill="none" stroke="#f4a460" stroke-width="3"/></svg>`,
    ),
  },
  {
    id: "positron",
    labelKey: "basemap.light",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#f5f5f0" width="80" height="80"/><path d="M0 40h80M40 0v80" stroke="#ddd" stroke-width="1.5"/></svg>`,
    ),
  },
  {
    id: "bright",
    labelKey: "basemap.bright",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#d4e6f1" width="80" height="80"/><rect x="8" y="12" width="20" height="16" fill="#fff" opacity=".9"/><rect x="32" y="28" width="28" height="20" fill="#fff" opacity=".85"/></svg>`,
    ),
  },
  {
    id: "satellite",
    labelKey: "basemap.satellite",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#2d4a2d" width="80" height="80"/><rect x="0" y="30" width="50" height="25" fill="#3a6b35"/><rect x="35" y="10" width="40" height="35" fill="#4a7c45"/><circle cx="60" cy="58" r="8" fill="#1a3050" opacity=".7"/></svg>`,
    ),
  },
  {
    id: "topo",
    labelKey: "basemap.terrain",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#f0e6d0" width="80" height="80"/><path d="M0 55 Q20 35 40 50 T80 30" fill="none" stroke="#8b6914" stroke-width="2"/><path d="M0 65 Q25 48 50 60 T80 45" fill="none" stroke="#a08030" stroke-width="1.5"/></svg>`,
    ),
  },
  {
    id: "osm",
    labelKey: "basemap.osm",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#f2efe9" width="80" height="80"/><path d="M0 52h80M52 0v80" stroke="#fff" stroke-width="4"/><path d="M0 52h80M52 0v80" stroke="#ffd500" stroke-width="2"/></svg>`,
    ),
  },
  {
    id: "dark",
    labelKey: "basemap.dark",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#1a1a2e" width="80" height="80"/><path d="M0 45h80M30 0v80" stroke="#333" stroke-width="2"/></svg>`,
    ),
  },
  {
    id: "fiord",
    labelKey: "basemap.fiord",
    preview: svgPreview(
      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect fill="#1e3a5f" width="80" height="80"/><rect x="0" y="45" width="80" height="35" fill="#0d2137"/><path d="M10 50 L40 20 L70 55" fill="#2a5080" opacity=".8"/></svg>`,
    ),
  },
];

export function getBasemapStyleUrl(id: string): string {
  return BASEMAP_STYLES[id as keyof typeof BASEMAP_STYLES] ?? BASEMAP_STYLES.openfreemap;
}

export function getBasemapStyle(id: string): string | StyleSpecification {
  if (id in RASTER_STYLES) {
    return RASTER_STYLES[id as keyof typeof RASTER_STYLES];
  }
  return getBasemapStyleUrl(id);
}

export function getBasemapPreset(id: string): BasemapPreset | undefined {
  return BASEMAP_PRESETS.find((p) => p.id === id);
}
