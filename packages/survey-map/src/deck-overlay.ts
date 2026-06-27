import type { Layer } from "@deck.gl/core";
import type maplibregl from "maplibre-gl";

export interface DeckOverlayController {
  readonly mounted: boolean;
  mount(map: maplibregl.Map): Promise<void>;
  unmount(): void;
  setLayers(layers: Layer[]): void;
  pick(x: number, y: number): unknown;
}

type MapboxOverlayCtor = new (opts: {
  interleaved?: boolean;
  layers?: Layer[];
}) => {
  setProps(props: { layers?: Layer[] }): void;
  pickObjects(opts: { x: number; y: number; radius?: number }): unknown[];
  onAdd(map: maplibregl.Map): void;
  onRemove(): void;
};

export class DeckOverlayControllerImpl implements DeckOverlayController {
  private map: maplibregl.Map | null = null;
  private overlay: InstanceType<MapboxOverlayCtor> | null = null;
  private layers: Layer[] = [];

  get mounted(): boolean {
    return this.overlay != null;
  }

  async mount(map: maplibregl.Map): Promise<void> {
    if (this.overlay) return;
    const { MapboxOverlay } = (await import("@deck.gl/mapbox")) as {
      MapboxOverlay: MapboxOverlayCtor;
    };
    this.map = map;
    this.overlay = new MapboxOverlay({ interleaved: true, layers: this.layers });
    map.addControl(this.overlay as unknown as maplibregl.IControl);
  }

  unmount(): void {
    if (!this.map || !this.overlay) return;
    this.map.removeControl(this.overlay as unknown as maplibregl.IControl);
    this.overlay = null;
    this.map = null;
  }

  setLayers(layers: Layer[]): void {
    this.layers = layers;
    this.overlay?.setProps({ layers });
  }

  pick(x: number, y: number): unknown {
    if (!this.overlay) return null;
    const hits = this.overlay.pickObjects({ x, y, radius: 4 });
    return hits[0] ?? null;
  }
}

/** @deprecated Use DeckOverlayControllerImpl */
export async function getDeckBridge(): Promise<{
  ready: boolean;
  message: string;
}> {
  return {
    ready: true,
    message: "deck.gl overlay available via DeckOverlayControllerImpl",
  };
}
