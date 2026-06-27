export interface DynamicResolutionOptions {
  targetFps?: number;
  minScale?: number;
  maxScale?: number;
  /** Scale step per adjustment. */
  step?: number;
}

/**
 * Adjusts render resolution scale based on measured FPS.
 */
export class DynamicResolutionController {
  private scale: number;
  private readonly targetFps: number;
  private readonly minScale: number;
  private readonly maxScale: number;
  private readonly step: number;

  constructor(options: DynamicResolutionOptions = {}) {
    this.targetFps = options.targetFps ?? 30;
    this.minScale = options.minScale ?? 0.5;
    this.maxScale = options.maxScale ?? 1;
    this.step = options.step ?? 0.05;
    this.scale = this.maxScale;
  }

  getScale(): number {
    return this.scale;
  }

  setScale(scale: number): void {
    this.scale = clamp(scale, this.minScale, this.maxScale);
  }

  reset(): void {
    this.scale = this.maxScale;
  }

  /** Feed latest FPS; returns updated scale factor. */
  update(fps: number): number {
    if (fps <= 0) return this.scale;
    if (fps < this.targetFps * 0.85) {
      this.scale = clamp(this.scale - this.step, this.minScale, this.maxScale);
    } else if (fps > this.targetFps * 1.1) {
      this.scale = clamp(this.scale + this.step, this.minScale, this.maxScale);
    }
    return this.scale;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
