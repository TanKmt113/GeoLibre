import type { MapFrameSpec } from "@survey/print";

type CaptureFn = (frame: MapFrameSpec) => Promise<string>;

let captureFn: CaptureFn | null = null;

export function registerPrintMapCapture(fn: CaptureFn): void {
  captureFn = fn;
}

export function unregisterPrintMapCapture(): void {
  captureFn = null;
}

export async function captureMapForPrint(frame: MapFrameSpec): Promise<string> {
  if (!captureFn) throw new Error("Map capture not ready");
  return captureFn(frame);
}
