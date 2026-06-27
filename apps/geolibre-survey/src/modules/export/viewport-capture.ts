/** Viewport capture for 3D export (MapLibre canvas includes deck overlay). */
type ViewportCaptureFn = () => Promise<string>;

let viewportCaptureFn: ViewportCaptureFn | null = null;

export function registerViewportCapture(fn: ViewportCaptureFn): void {
  viewportCaptureFn = fn;
}

export function unregisterViewportCapture(): void {
  viewportCaptureFn = null;
}

export async function captureViewportDataUrl(): Promise<string> {
  if (!viewportCaptureFn) throw new Error("Viewport capture not ready");
  return viewportCaptureFn();
}
