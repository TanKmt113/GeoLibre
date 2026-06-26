import maplibregl from "maplibre-gl";
import type { MapViewState } from "@survey/core";
import { getBasemapStyleUrl } from "./basemaps.js";

export interface MapControllerOptions {
  container: HTMLElement;
  basemapId?: string;
  initialView?: MapViewState;
  showFps?: boolean;
}

/**
 * MapLibre lifecycle wrapper — single source of map instance management.
 */
export class MapController {
  private map: maplibregl.Map | null = null;
  private fpsEl: HTMLElement | null = null;
  private rafId = 0;
  private frameCount = 0;
  private lastFpsTime = performance.now();

  constructor(private options: MapControllerOptions) {}

  init(): maplibregl.Map {
    const { container, basemapId = "openfreemap", initialView } = this.options;
    this.map = new maplibregl.Map({
      container,
      style: getBasemapStyleUrl(basemapId),
      center: initialView?.center ?? [105.8342, 21.0278],
      zoom: initialView?.zoom ?? 6,
      bearing: initialView?.bearing ?? 0,
      pitch: initialView?.pitch ?? 0,
    });

    this.map.addControl(new maplibregl.NavigationControl(), "top-right");
    this.map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

    if (this.options.showFps) {
      this.startFpsOverlay(container);
    }

    return this.map;
  }

  getMap(): maplibregl.Map | null {
    return this.map;
  }

  syncView(view: MapViewState): void {
    if (!this.map) return;
    this.map.jumpTo({
      center: view.center,
      zoom: view.zoom,
      bearing: view.bearing,
      pitch: view.pitch,
    });
  }

  destroy(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.fpsEl?.remove();
    this.map?.remove();
    this.map = null;
  }

  private startFpsOverlay(container: HTMLElement): void {
    this.fpsEl = document.createElement("div");
    this.fpsEl.className =
      "pointer-events-none absolute left-2 top-2 z-10 rounded bg-black/60 px-2 py-1 text-xs text-white";
    this.fpsEl.textContent = "FPS: --";
    container.style.position = "relative";
    container.appendChild(this.fpsEl);

    const tick = () => {
      this.frameCount++;
      const now = performance.now();
      if (now - this.lastFpsTime >= 1000) {
        const fps = Math.round(
          (this.frameCount * 1000) / (now - this.lastFpsTime),
        );
        if (this.fpsEl) this.fpsEl.textContent = `FPS: ${fps}`;
        this.frameCount = 0;
        this.lastFpsTime = now;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
