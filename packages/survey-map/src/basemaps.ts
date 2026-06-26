/** Default basemap style URLs for Phase 1. */
export const BASEMAP_STYLES = {
  openfreemap: "https://tiles.openfreemap.org/styles/liberty",
  cartoLight: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  cartoDark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
} as const;

export type BasemapId = keyof typeof BASEMAP_STYLES;

export function getBasemapStyleUrl(id: string): string {
  return BASEMAP_STYLES[id as BasemapId] ?? BASEMAP_STYLES.openfreemap;
}
