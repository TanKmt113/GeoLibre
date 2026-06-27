import AUTO_CAD_COLOR_INDEX from "dxf-parser/dist/AutoCadColorIndex.js";

/** Relative luminance above which a CAD color is remapped for light basemaps. */
const LIGHT_NEUTRAL_MIN = 180;
const LIGHT_NEUTRAL_CHROMA = 40;

/** Fallback when a near-white color has no layer name to derive from. */
const LIGHT_COLOR_FALLBACK = "#374151";

/** Convert AutoCAD color (ACI 1–255 or packed RGB) to a CSS hex color. */
export function cadColorToHex(
  color?: number,
  fallbackLayerName?: string,
): string {
  const raw = resolveCadColorRaw(color, fallbackLayerName);
  return ensureMapVisibleColor(raw, fallbackLayerName);
}

/** Map color for light basemaps — remaps near-white CAD colors (ACI 7, etc.). */
export function ensureMapVisibleColor(
  hex: string,
  fallbackLayerName?: string,
): string {
  if (!isTooLightForLightBasemap(hex)) return hex;
  if (fallbackLayerName) return layerNameToColor(fallbackLayerName);
  return darkenHex(hex, 0.35) ?? LIGHT_COLOR_FALLBACK;
}

function resolveCadColorRaw(
  color?: number,
  fallbackLayerName?: string,
): string {
  if (color == null || color === 0 || color === 256) {
    return fallbackLayerName
      ? layerNameToColor(fallbackLayerName)
      : "#2563eb";
  }

  if (color > 255) {
    return rgbIntToHex(color);
  }

  const rgb = AUTO_CAD_COLOR_INDEX[color];
  if (rgb != null && rgb > 0) {
    return rgbIntToHex(rgb);
  }

  return fallbackLayerName
    ? layerNameToColor(fallbackLayerName)
    : "#2563eb";
}

/** @deprecated Use {@link cadColorToHex} — kept for ACI-only callers. */
export function aciToHex(aci: number): string {
  return cadColorToHex(aci);
}

function rgbIntToHex(rgb: number): string {
  const r = (rgb >> 16) & 0xff;
  const g = (rgb >> 8) & 0xff;
  const b = rgb & 0xff;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** Stable hue per layer name when the DWG layer table has no color. */
export function layerNameToColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  const hue = hash % 360;
  return hslToHex(hue, 62, 42);
}

function hslToHex(h: number, s: number, l: number): string {
  const sat = s / 100;
  const lit = l / 100;
  const a = sat * Math.min(lit, 1 - lit);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lit - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function parseHex(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((c) => c + c)
          .join("")
      : normalized;
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

function isTooLightForLightBasemap(hex: string): boolean {
  const { r, g, b } = parseHex(hex);
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  const chroma = max - min;
  // Near-white (ACI 7) or light gray — invisible on positron/street basemaps.
  if (min >= 245) return true;
  if (min >= LIGHT_NEUTRAL_MIN && chroma <= LIGHT_NEUTRAL_CHROMA) return true;
  return false;
}

function darkenHex(hex: string, mix: number): string | null {
  if (!/^#?[0-9a-f]{3,6}$/i.test(hex)) return null;
  const { r, g, b } = parseHex(hex);
  const t = Math.max(0, Math.min(1, mix));
  const dr = Math.round(r * (1 - t));
  const dg = Math.round(g * (1 - t));
  const db = Math.round(b * (1 - t));
  const next = rgbToHex(dr, dg, db);
  if (isTooLightForLightBasemap(next)) return LIGHT_COLOR_FALLBACK;
  return next;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
