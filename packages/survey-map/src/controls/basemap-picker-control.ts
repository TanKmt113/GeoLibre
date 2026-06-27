import type { IControl, Map } from "maplibre-gl";
import { BASEMAP_PRESETS, getBasemapPreset, type BasemapId } from "../basemaps.js";
import { createBasemapTriggerIcon } from "./basemap-icons.js";

export interface BasemapPickerControlOptions {
  getActiveId: () => string;
  onSelect: (id: BasemapId) => void;
  /** Resolve i18n keys to display labels. */
  getLabel: (labelKey: string) => string;
}

/**
 * Thumbnail basemap switcher — stacks below the compass in top-right controls.
 */
export class BasemapPickerControl implements IControl {
  private container!: HTMLElement;
  private panel!: HTMLElement;
  private trigger!: HTMLButtonElement;
  private map!: Map;
  private open = false;

  constructor(private readonly options: BasemapPickerControlOptions) {}

  onAdd(map: Map): HTMLElement {
    this.map = map;
    this.container = document.createElement("div");
    this.container.className =
      "maplibregl-ctrl maplibregl-ctrl-group survey-basemap-picker";

    this.trigger = document.createElement("button");
    this.trigger.type = "button";
    this.trigger.className = "survey-basemap-picker__trigger";
    this.trigger.title = this.options.getLabel("basemap.switch");
    this.trigger.setAttribute("aria-label", this.options.getLabel("basemap.switch"));
    this.trigger.setAttribute("aria-expanded", "false");
    this.trigger.setAttribute("aria-haspopup", "true");
    this.trigger.dataset.testid = "basemap-picker-trigger";

    const icon = document.createElement("span");
    icon.className = "survey-basemap-picker__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.appendChild(createBasemapTriggerIcon());
    this.trigger.appendChild(icon);

    this.panel = document.createElement("div");
    this.panel.className = "survey-basemap-picker__panel";
    this.panel.hidden = true;
    this.panel.dataset.testid = "basemap-picker-panel";

    for (const preset of BASEMAP_PRESETS) {
      const item = document.createElement("div");
      item.setAttribute("role", "button");
      item.tabIndex = 0;
      item.className = "survey-basemap-picker__item";
      item.dataset.basemapId = preset.id;
      item.dataset.testid = `basemap-option-${preset.id}`;

      const img = document.createElement("img");
      img.src = preset.preview;
      img.alt = "";
      img.className = "survey-basemap-picker__item-thumb";
      img.draggable = false;

      const label = document.createElement("span");
      label.className = "survey-basemap-picker__item-label";
      label.textContent = this.options.getLabel(preset.labelKey);

      item.appendChild(img);
      item.appendChild(label);
      item.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.options.onSelect(preset.id);
        this.setActiveId(preset.id);
        this.closePanel();
      });
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.options.onSelect(preset.id);
          this.setActiveId(preset.id);
          this.closePanel();
        }
      });
      this.panel.appendChild(item);
    }

    this.trigger.addEventListener("click", this.onTriggerClick);
    document.addEventListener("click", this.onDocumentClick);

    this.container.appendChild(this.trigger);
    this.container.appendChild(this.panel);
    this.setActiveId(this.options.getActiveId());
    return this.container;
  }

  onRemove(): void {
    this.trigger.removeEventListener("click", this.onTriggerClick);
    document.removeEventListener("click", this.onDocumentClick);
    this.container.remove();
  }

  setActiveId(id: string): void {
    const preset = getBasemapPreset(id) ?? BASEMAP_PRESETS[0]!;
    this.trigger.title = this.options.getLabel(preset.labelKey);
    this.trigger.setAttribute(
      "aria-label",
      `${this.options.getLabel("basemap.switch")}: ${this.options.getLabel(preset.labelKey)}`,
    );
    for (const el of this.panel.querySelectorAll<HTMLElement>(
      ".survey-basemap-picker__item",
    )) {
      const active = el.dataset.basemapId === preset.id;
      el.classList.toggle("survey-basemap-picker__item--active", active);
      el.setAttribute("aria-pressed", String(active));
    }
  }

  refreshLabels(getLabel: (key: string) => string): void {
    this.trigger.title = getLabel("basemap.switch");
    this.trigger.setAttribute("aria-label", getLabel("basemap.switch"));
    for (const preset of BASEMAP_PRESETS) {
      const item = this.panel.querySelector<HTMLElement>(
        `[data-basemap-id="${preset.id}"]`,
      );
      const label = item?.querySelector(".survey-basemap-picker__item-label");
      if (label) label.textContent = getLabel(preset.labelKey);
    }
  }

  private onTriggerClick = (e: MouseEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    if (this.open) this.closePanel();
    else this.openPanel();
  };

  private onDocumentClick = (e: MouseEvent): void => {
    if (!this.open) return;
    if (this.container.contains(e.target as Node)) return;
    this.closePanel();
  };

  private openPanel(): void {
    this.open = true;
    this.panel.hidden = false;
    this.trigger.setAttribute("aria-expanded", "true");
    this.trigger.classList.add("survey-basemap-picker__trigger--open");
  }

  private closePanel(): void {
    this.open = false;
    this.panel.hidden = true;
    this.trigger.setAttribute("aria-expanded", "false");
    this.trigger.classList.remove("survey-basemap-picker__trigger--open");
  }
}
