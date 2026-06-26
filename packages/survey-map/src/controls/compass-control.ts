import type { IControl, Map } from "maplibre-gl";

/** Simple compass control showing map bearing. */
export class CompassControl implements IControl {
  private container!: HTMLElement;
  private map!: Map;

  onAdd(map: Map): HTMLElement {
    this.map = map;
    this.container = document.createElement("div");
    this.container.className =
      "maplibregl-ctrl maplibregl-ctrl-group cursor-pointer";
    this.container.innerHTML =
      '<button type="button" title="Reset bearing" style="width:29px;height:29px;font-size:14px">🧭</button>';
    this.container.onclick = () => map.easeTo({ bearing: 0, pitch: 0 });
    map.on("rotate", this.update);
    map.on("pitch", this.update);
    this.update();
    return this.container;
  }

  onRemove(): void {
    this.map.off("rotate", this.update);
    this.map.off("pitch", this.update);
    this.container.remove();
  }

  private update = (): void => {
    const bearing = Math.round(this.map.getBearing());
    const btn = this.container.querySelector("button");
    if (btn) btn.style.transform = `rotate(${-bearing}deg)`;
  };
}
