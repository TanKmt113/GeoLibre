import type { LayerNode } from "@survey/core";
import { GeoJsonLayer } from "@deck.gl/layers";
import type { Layer } from "@deck.gl/core";
import type maplibregl from "maplibre-gl";
import type { PhotogrammetryEngine } from "./photogrammetry-engine.js";
import type { PhotogrammetryMission, PhotogrammetryVisibility } from "./types.js";

export interface PhotogrammetryOverlayDeps {
  getLayers: () => LayerNode[];
  engine: PhotogrammetryEngine;
}

const MAP_PREFIX = "survey-photo";

function missionLayers(layers: LayerNode[]): LayerNode[] {
  return layers.filter((l) => l.type === "photogrammetry" && l.visible !== false);
}

function stationsToFc(stations: PhotogrammetryMission["stations"]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: stations.map((s) => ({
      type: "Feature",
      id: s.id,
      properties: {
        kind: "camera",
        photoId: s.photoId,
        omega: s.orientation[0],
        phi: s.orientation[1],
        kappa: s.orientation[2],
      },
      geometry: { type: "Point", coordinates: s.position },
    })),
  };
}

function layerStyle(kind: string): {
  lineColor?: [number, number, number, number];
  fillColor?: [number, number, number, number];
  pointRadius?: number;
} {
  switch (kind) {
    case "flight":
      return { lineColor: [0, 180, 255, 220] };
    case "footprint":
      return { fillColor: [255, 200, 0, 60], lineColor: [255, 180, 0, 180] };
    case "gcp":
      return { pointRadius: 8, fillColor: [255, 60, 60, 220] };
    case "tie":
      return { pointRadius: 5, fillColor: [180, 80, 255, 200] };
    case "camera":
      return { pointRadius: 6, fillColor: [40, 220, 120, 230] };
    case "boundary":
      return { lineColor: [255, 255, 255, 200], fillColor: [255, 255, 255, 20] };
    default:
      return {};
  }
}

export class PhotogrammetryOverlaySync {
  constructor(private readonly deps: PhotogrammetryOverlayDeps) {}

  buildDeckLayers(): Layer[] {
    const out: Layer[] = [];
    for (const layer of missionLayers(this.deps.getLayers())) {
      const mission = this.deps.engine.getMission(layer.id);
      if (!mission) continue;
      const vis = this.deps.engine.getVisibility(layer.id);
      const opacity = layer.opacity ?? 1;

      if (vis.flightLines !== false && mission.flightLines.features.length > 0) {
        const style = layerStyle("flight");
        out.push(
          new GeoJsonLayer({
            id: `photo-flight-${layer.id}`,
            data: mission.flightLines,
            opacity,
            pickable: false,
            stroked: true,
            filled: false,
            getLineColor: style.lineColor ?? [0, 180, 255, 220],
            getLineWidth: 2,
          }),
        );
      }

      if (vis.footprints !== false && mission.footprints.features.length > 0) {
        const style = layerStyle("footprint");
        out.push(
          new GeoJsonLayer({
            id: `photo-footprint-${layer.id}`,
            data: mission.footprints,
            opacity,
            pickable: false,
            stroked: true,
            filled: true,
            getFillColor: style.fillColor ?? [255, 200, 0, 60],
            getLineColor: style.lineColor ?? [255, 180, 0, 180],
          }),
        );
      }

      if (vis.cameraStations !== false && mission.stations.length > 0) {
        const style = layerStyle("camera");
        out.push(
          new GeoJsonLayer({
            id: `photo-camera-${layer.id}`,
            data: stationsToFc(mission.stations),
            opacity,
            pickable: true,
            pointType: "circle",
            getPointRadius: style.pointRadius ?? 6,
            getFillColor: style.fillColor ?? [40, 220, 120, 230],
          }),
        );
      }

      if (vis.gcps !== false && mission.gcps.features.length > 0) {
        const style = layerStyle("gcp");
        out.push(
          new GeoJsonLayer({
            id: `photo-gcp-${layer.id}`,
            data: mission.gcps,
            opacity,
            pickable: true,
            pointType: "circle",
            getPointRadius: style.pointRadius ?? 8,
            getFillColor: style.fillColor ?? [255, 60, 60, 220],
          }),
        );
      }

      if (vis.tiePoints !== false && mission.tiePoints.features.length > 0) {
        const style = layerStyle("tie");
        out.push(
          new GeoJsonLayer({
            id: `photo-tie-${layer.id}`,
            data: mission.tiePoints,
            opacity,
            pickable: false,
            pointType: "circle",
            getPointRadius: style.pointRadius ?? 5,
            getFillColor: style.fillColor ?? [180, 80, 255, 200],
          }),
        );
      }

      if (vis.missionBoundary !== false && mission.missionBoundary) {
        const style = layerStyle("boundary");
        out.push(
          new GeoJsonLayer({
            id: `photo-boundary-${layer.id}`,
            data: {
              type: "FeatureCollection",
              features: [mission.missionBoundary],
            },
            opacity,
            pickable: false,
            stroked: true,
            filled: true,
            getLineColor: style.lineColor ?? [255, 255, 255, 200],
            getFillColor: style.fillColor ?? [255, 255, 255, 20],
          }),
        );
      }
    }
    return out;
  }

  /** Sync photogrammetry overlays as MapLibre GeoJSON layers (2D / base map). */
  syncMapLibre(map: maplibregl.Map, visibility?: PhotogrammetryVisibility): void {
    const activeIds = new Set<string>();

    for (const layer of missionLayers(this.deps.getLayers())) {
      const mission = this.deps.engine.getMission(layer.id);
      if (!mission) continue;
      const vis = visibility ?? this.deps.engine.getVisibility(layer.id);
      const specs: Array<{ suffix: string; data: GeoJSON.FeatureCollection; kind: string }> = [];

      if (vis.flightLines !== false) {
        specs.push({ suffix: "flight", data: mission.flightLines, kind: "line" });
      }
      if (vis.footprints !== false) {
        specs.push({ suffix: "footprint", data: mission.footprints, kind: "fill" });
      }
      if (vis.cameraStations !== false && mission.stations.length > 0) {
        specs.push({
          suffix: "camera",
          data: stationsToFc(mission.stations),
          kind: "circle",
        });
      }
      if (vis.gcps !== false) {
        specs.push({ suffix: "gcp", data: mission.gcps, kind: "circle" });
      }
      if (vis.tiePoints !== false) {
        specs.push({ suffix: "tie", data: mission.tiePoints, kind: "circle" });
      }
      if (vis.missionBoundary !== false && mission.missionBoundary) {
        specs.push({
          suffix: "boundary",
          data: { type: "FeatureCollection", features: [mission.missionBoundary] },
          kind: "line",
        });
      }

      for (const spec of specs) {
        const sourceId = `${MAP_PREFIX}-${layer.id}-${spec.suffix}`;
        const mapLayerId = `${sourceId}-layer`;
        activeIds.add(sourceId);
        activeIds.add(mapLayerId);

        const existing = map.getSource(sourceId);
        if (existing && "setData" in existing) {
          existing.setData(spec.data);
        } else {
          map.addSource(sourceId, { type: "geojson", data: spec.data });
        }

        if (!map.getLayer(mapLayerId)) {
          if (spec.kind === "line") {
            map.addLayer({
              id: mapLayerId,
              type: "line",
              source: sourceId,
              paint: { "line-color": "#00b4ff", "line-width": 2 },
            });
          } else if (spec.kind === "fill") {
            map.addLayer({
              id: mapLayerId,
              type: "fill",
              source: sourceId,
              paint: { "fill-color": "#ffc800", "fill-opacity": 0.25 },
            });
            map.addLayer({
              id: `${mapLayerId}-outline`,
              type: "line",
              source: sourceId,
              paint: { "line-color": "#ffb400", "line-width": 1 },
            });
            activeIds.add(`${mapLayerId}-outline`);
          } else {
            map.addLayer({
              id: mapLayerId,
              type: "circle",
              source: sourceId,
              paint: {
                "circle-radius": spec.suffix === "gcp" ? 6 : 4,
                "circle-color":
                  spec.suffix === "gcp"
                    ? "#ff3c3c"
                    : spec.suffix === "camera"
                      ? "#28dc78"
                      : "#b450ff",
              },
            });
          }
        }
      }
    }

    const style = map.getStyle();
    if (!style) return;

    for (const id of style.layers?.map((l) => l.id) ?? []) {
      if (id.startsWith(MAP_PREFIX) && !activeIds.has(id)) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
    }
    for (const id of Object.keys(style.sources ?? {})) {
      if (id.startsWith(MAP_PREFIX) && !activeIds.has(id)) {
        if (map.getSource(id)) map.removeSource(id);
      }
    }
  }

  clearMapLibre(map: maplibregl.Map): void {
    const style = map.getStyle();
    if (!style) return;

    const layerIds = style.layers?.map((l) => l.id) ?? [];
    for (const id of layerIds) {
      if (id.startsWith(MAP_PREFIX) && map.getLayer(id)) map.removeLayer(id);
    }
    for (const id of Object.keys(style.sources ?? {})) {
      if (id.startsWith(MAP_PREFIX) && map.getSource(id)) map.removeSource(id);
    }
  }
}
