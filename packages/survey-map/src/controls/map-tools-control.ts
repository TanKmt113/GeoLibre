import type { IControl, Map } from "maplibre-gl";
import {
  BASEMAP_PRESETS,
  getBasemapPreset,
  type BasemapId,
} from "../basemaps.js";
import type { BasemapPickerControlOptions } from "./basemap-picker-control.js";
import {
  createBasemapTriggerIcon,
  createCompassIcon,
} from "./basemap-icons.js";

export type MapToolsControlOptions = BasemapPickerControlOptions;

/**
 * Compass + basemap picker. Basemap sheet opens at map bottom center (mobile-style).
 */
export class MapToolsControl implements IControl {
  private container!: HTMLElement;
  private panel!: HTMLElement;
  private compassBtn!: HTMLButtonElement;
  private compassNeedle!: SVGSVGElement;
  private basemapBtn!: HTMLButtonElement;
  private map!: Map;
  private open = false;

  constructor(private readonly options: MapToolsControlOptions) {}

  onAdd(map: Map): HTMLElement {
    this.map = map;
    this.container = document.createElement("div");
    this.container.className =
      "maplibregl-ctrl maplibregl-ctrl-group survey-map-tools";

    this.compassBtn = this.createToolButton(
      "survey-map-tools__btn survey-map-tools__btn--compass",
      this.options.getLabel("basemap.compassReset"),
    );
    this.compassNeedle = createCompassIcon();
    this.compassBtn.appendChild(this.compassNeedle);
    this.compassBtn.addEventListener("click", this.onCompassClick);

    this.basemapBtn = this.createToolButton(
      "survey-map-tools__btn survey-map-tools__btn--basemap",
      this.options.getLabel("basemap.switch"),
    );
    this.basemapBtn.setAttribute("aria-haspopup", "true");
    this.basemapBtn.dataset.testid = "basemap-picker-trigger";
    this.basemapBtn.appendChild(createBasemapTriggerIcon());
    this.basemapBtn.addEventListener("click", this.onBasemapClick);

    this.panel = document.createElement("div");
    this.panel.className = "survey-map-tools__panel";
    this.panel.hidden = true;
    this.panel.dataset.testid = "basemap-picker-panel";
    this.panel.setAttribute("role", "menu");
    this.panel.setAttribute("aria-label", this.options.getLabel("basemap.switch"));

    for (const preset of BASEMAP_PRESETS) {
      this.panel.appendChild(
        this.createBasemapItem(preset.id, preset.preview, preset.labelKey),
      );
    }

    map.getContainer().appendChild(this.panel);

    document.addEventListener("click", this.onDocumentClick);
    map.on("rotate", this.updateCompass);
    map.on("pitch", this.updateCompass);

    this.container.appendChild(this.compassBtn);
    this.container.appendChild(this.basemapBtn);
    this.setActiveId(this.options.getActiveId());
    this.updateCompass();
    return this.container;
  }

  onRemove(): void {
    this.compassBtn.removeEventListener("click", this.onCompassClick);
    this.basemapBtn.removeEventListener("click", this.onBasemapClick);
    document.removeEventListener("click", this.onDocumentClick);
    this.map.off("rotate", this.updateCompass);
    this.map.off("pitch", this.updateCompass);
    this.panel.remove();
    this.container.remove();
  }

  setActiveId(id: string): void {
    const preset = getBasemapPreset(id) ?? BASEMAP_PRESETS[0]!;
    const label = this.options.getLabel(preset.labelKey);
    this.basemapBtn.title = label;
    this.basemapBtn.setAttribute(
      "aria-label",
      `${this.options.getLabel("basemap.switch")}: ${label}`,
    );
    for (const el of this.panel.querySelectorAll<HTMLElement>(
      ".survey-map-tools__item",
    )) {
      const active = el.dataset.basemapId === preset.id;
      el.classList.toggle("survey-map-tools__item--active", active);
      el.setAttribute("aria-pressed", String(active));
    }
  }

  refreshLabels(getLabel: (key: string) => string): void {
    this.compassBtn.title = getLabel("basemap.compassReset");
    this.compassBtn.setAttribute("aria-label", getLabel("basemap.compassReset"));
    this.panel.setAttribute("aria-label", getLabel("basemap.switch"));
    this.basemapBtn.title = getLabel("basemap.switch");
    for (const preset of BASEMAP_PRESETS) {
      const item = this.panel.querySelector<HTMLElement>(
        `[data-basemap-id="${preset.id}"]`,
      );
      const label = item?.querySelector(".survey-map-tools__item-label");
      if (label) label.textContent = getLabel(preset.labelKey);
    }
  }

  private createToolButton(className: string, label: string): HTMLButtonElement {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    btn.title = label;
    btn.setAttribute("aria-label", label);
    return btn;
  }

  private createBasemapItem(
    id: BasemapId,
    preview: string,
    labelKey: string,
  ): HTMLElement {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "survey-map-tools__item";
    item.dataset.basemapId = id;
    item.dataset.testid = `basemap-option-${id}`;
    item.setAttribute("role", "menuitemradio");

    const img = document.createElement("img");
    img.src = preview;
    img.alt = "";
    img.className = "survey-map-tools__item-thumb";
    img.draggable = false;

    const label = document.createElement("span");
    label.className = "survey-map-tools__item-label";
    label.textContent = this.options.getLabel(labelKey);

    item.appendChild(img);
    item.appendChild(label);
    item.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.options.onSelect(id);
      this.setActiveId(id);
      this.closePanel();
    });
    return item;
  }

  private onCompassClick = (e: MouseEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    this.closePanel();
    this.map.resetNorthPitch();
  };

  private onBasemapClick = (e: MouseEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    if (this.open) this.closePanel();
    else this.openPanel();
  };

  private onDocumentClick = (e: MouseEvent): void => {
    if (!this.open) return;
    const target = e.target as Node;
    if (this.container.contains(target) || this.panel.contains(target)) return;
    this.closePanel();
  };

  private openPanel(): void {
    this.open = true;
    this.panel.hidden = false;
    this.basemapBtn.setAttribute("aria-expanded", "true");
    this.basemapBtn.classList.add("survey-map-tools__btn--active");
  }

  private closePanel(): void {
    this.open = false;
    this.panel.hidden = true;
    this.basemapBtn.setAttribute("aria-expanded", "false");
    this.basemapBtn.classList.remove("survey-map-tools__btn--active");
  }

  private updateCompass = (): void => {
    const bearing = this.map.getBearing();
    this.compassNeedle.style.transform = `rotate(${-bearing}deg)`;
  };
}
