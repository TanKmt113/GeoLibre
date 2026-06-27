export type LowFpsCallback = (fps: number) => void;

export interface FpsMonitorOptions {
  /** FPS threshold that triggers low-FPS callbacks. */
  lowFpsThreshold?: number;
  /** Sample window in milliseconds. */
  sampleMs?: number;
}

/**
 * RAF-based FPS sampler with optional low-FPS notifications.
 */
export class FpsMonitor {
  private running = false;
  private rafId = 0;
  private frames = 0;
  private lastSample = 0;
  private fps = 0;
  private readonly lowFpsThreshold: number;
  private readonly sampleMs: number;
  private lowFpsCallbacks = new Set<LowFpsCallback>();

  constructor(options: FpsMonitorOptions = {}) {
    this.lowFpsThreshold = options.lowFpsThreshold ?? 24;
    this.sampleMs = options.sampleMs ?? 1000;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.frames = 0;
    this.lastSample = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      this.frames++;
      if (now - this.lastSample >= this.sampleMs) {
        this.fps = this.frames;
        this.frames = 0;
        this.lastSample = now;
        if (this.fps < this.lowFpsThreshold) {
          for (const cb of this.lowFpsCallbacks) cb(this.fps);
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.fps = 0;
    this.frames = 0;
  }

  getFps(): number {
    return this.fps;
  }

  isRunning(): boolean {
    return this.running;
  }

  onLowFps(callback: LowFpsCallback): () => void {
    this.lowFpsCallbacks.add(callback);
    return () => this.lowFpsCallbacks.delete(callback);
  }
}
