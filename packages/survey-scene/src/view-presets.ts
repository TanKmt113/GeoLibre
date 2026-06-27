import type { CameraState } from "./types.js";

export type ViewPresetId = "top" | "north" | "oblique";

export function applyViewPreset(
  camera: CameraState,
  preset: ViewPresetId,
): Partial<CameraState> {
  switch (preset) {
    case "top":
      return { pitch: 0, bearing: 0 };
    case "north":
      return { pitch: 45, bearing: 0 };
    case "oblique":
      return { pitch: 60, bearing: 45 };
    default:
      return {};
  }
}
