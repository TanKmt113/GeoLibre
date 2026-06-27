import type { CameraBookmark, CameraState } from "./types.js";

let nextId = 1;

export function createBookmark(
  name: string,
  camera: CameraState,
): CameraBookmark {
  return {
    id: `bm-${nextId++}`,
    name,
    center: [...camera.center],
    zoom: camera.zoom,
    bearing: camera.bearing,
    pitch: camera.pitch,
    projection: camera.projection,
  };
}

export function bookmarkToCamera(bookmark: CameraBookmark): CameraState {
  return {
    center: [...bookmark.center],
    zoom: bookmark.zoom,
    bearing: bookmark.bearing,
    pitch: bookmark.pitch,
    projection: bookmark.projection ?? "perspective",
  };
}
