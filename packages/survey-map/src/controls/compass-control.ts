import type { IControl, Map } from "maplibre-gl";

/** Compass control — resets bearing/pitch to north-up (MapLibre IControl). */
export class CompassControl implements IControl {
  private container!: HTMLElement;
  private button!: HTMLButtonElement;
  private map!: Map;

  onAdd(map: Map): HTMLElement {
    this.map = map;
    this.container = document.createElement("div");
    this.container.className = "maplibregl-ctrl maplibregl-ctrl-group";

    this.button = document.createElement("button");
    this.button.type = "button";
    this.button.title = "Reset bearing";
    this.button.setAttribute("aria-label", "Reset bearing");
    this.button.textContent = "🧭";
    this.button.style.cssText =
      "width:29px;height:29px;font-size:14px;display:flex;align-items:center;justify-content:center;cursor:pointer;";
    this.button.addEventListener("click", this.onClick);

    this.container.appendChild(this.button);
    map.on("rotate", this.update);
    map.on("pitch", this.update);
    this.update();
    return this.container;
  }

  onRemove(): void {
    this.button.removeEventListener("click", this.onClick);
    this.map.off("rotate", this.update);
    this.map.off("pitch", this.update);
    this.container.remove();
  }

  private onClick = (e: MouseEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    this.map.resetNorthPitch();
  };

  private update = (): void => {
    const bearing = this.map.getBearing();
    this.button.style.transform = `rotate(${-bearing}deg)`;
  };
}
