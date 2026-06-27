/** Phase 5 — 3D scene, layers, and analysis types (schema 1.4.0). */

export type ViewMode = "2d" | "2.5d" | "3d";

export type CameraProjection = "perspective" | "orthographic";

export interface CameraBookmark {
  id: string;
  name: string;
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
  projection?: CameraProjection;
}

export interface SceneConfig {
  viewMode: ViewMode;
  projection: CameraProjection;
  lightingEnabled: boolean;
  fogEnabled: boolean;
  fogDensity?: number;
  bookmarks: CameraBookmark[];
  activeBookmarkId?: string | null;
}

export const DEFAULT_SCENE_CONFIG: SceneConfig = {
  viewMode: "2d",
  projection: "perspective",
  lightingEnabled: true,
  fogEnabled: false,
  bookmarks: [],
  activeBookmarkId: null,
};

export type PointColorMode =
  | "classification"
  | "elevation"
  | "intensity"
  | "rgb"
  | "return"
  | "single";

export interface BBox3D {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface Layer3DMetadata {
  renderMode?: "maplibre" | "deck" | "hybrid";
  deckLayerId?: string;
  lodBias?: number;
  elevationOffset?: number;
  clippingBox?: BBox3D;
  sectionBox?: BBox3D;
  colorMode?: PointColorMode;
  pointSize?: number;
  edlEnabled?: boolean;
  opacity3d?: number;
}
