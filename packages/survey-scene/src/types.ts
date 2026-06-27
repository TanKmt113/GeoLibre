/** Phase 5 scene domain types — see specs/005-3d-terrain-lidar/data-model.md */

export type ViewMode = "2d" | "2.5d" | "3d";
export type CameraProjection = "perspective" | "orthographic";

export interface CameraState {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
  projection: CameraProjection;
}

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

export interface LightingOptions {
  ambientIntensity?: number;
  directionalIntensity?: number;
}

export const DEFAULT_SCENE_CONFIG: SceneConfig = {
  viewMode: "2d",
  projection: "perspective",
  lightingEnabled: true,
  fogEnabled: false,
  bookmarks: [],
  activeBookmarkId: null,
};

export const SCENE_PACKAGE_VERSION = "0.1.0";
