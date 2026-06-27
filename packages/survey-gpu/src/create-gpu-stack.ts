import { DynamicResolutionController } from "./dynamic-resolution.js";
import { FpsMonitor } from "./fps-monitor.js";
import { GpuResourceManager } from "./gpu-resource-manager.js";

export function createGpuStack(budgetMb = 512) {
  const resources = new GpuResourceManager(budgetMb * 1024 * 1024);
  const fps = new FpsMonitor({ lowFpsThreshold: 24 });
  const resolution = new DynamicResolutionController({ targetFps: 30 });

  fps.onLowFps((measured) => {
    resolution.update(measured);
    resources.evictUnderPressure();
  });

  return { resources, fps, resolution };
}

export type GpuStack = ReturnType<typeof createGpuStack>;
