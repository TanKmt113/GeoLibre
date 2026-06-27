import type { PageSize, PageSizePreset } from "./types.js";

export const PAGE_SIZE_MM: Record<
  PageSizePreset,
  { widthMm: number; heightMm: number }
> = {
  A4: { widthMm: 210, heightMm: 297 },
  A3: { widthMm: 297, heightMm: 420 },
  A2: { widthMm: 420, heightMm: 594 },
  A1: { widthMm: 594, heightMm: 841 },
  A0: { widthMm: 841, heightMm: 1189 },
};

export function resolvePageSizeMm(pageSize: PageSize): {
  widthMm: number;
  heightMm: number;
} {
  if (typeof pageSize === "string") return PAGE_SIZE_MM[pageSize];
  return pageSize;
}

export function mmToPt(mm: number): number {
  return (mm * 72) / 25.4;
}
