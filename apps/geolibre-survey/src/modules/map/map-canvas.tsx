import { useEffect, useRef, useState } from "react";
import {
  MapController,
  CompassControl,
  LayerSyncController,
  queryFeaturesAtPoint,
  getSurveyLayerIds,
  attachBoxSelect,
  flashFeature,
} from "@survey/map";
import {
  useAppStore,
  useProjectStore,
  useFeatureStore,
  useSelectionStore,
} from "@survey/core";
import { useSurveyServices } from "@/core/providers";
import { DropZone } from "@/modules/import/drop-zone";
import { FeaturePopup } from "@/modules/map/feature-popup";
import { FeatureTooltip } from "@/modules/map/feature-tooltip";
import type { GeoFeature } from "@survey/core";
import type maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export function MapCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const basemapId = useProjectStore((s) => s.settings.defaultBasemapId);
  const showFps = useAppStore((s) => s.settings.performance.showFps);
  const setPointerCoords = useAppStore((s) => s.setPointerCoords);
  const layers = useProjectStore((s) => s.layers);
  const featureRevision = useFeatureStore((s) => {
    let rev = 0;
    for (const l of layers) {
      if (l.type === "vector") rev += s.layers.get(l.id)?.revision ?? 0;
    }
    return rev;
  });
  const syncRef = useRef<LayerSyncController | null>(null);
  const selectionMode = useSelectionStore((s) => s.mode);
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const hoverId = useSelectionStore((s) => s.hoverFeatureId);
  const flashId = useSelectionStore((s) => s.flashFeatureId);
  const activeLayerId = useSelectionStore((s) => s.activeLayerId);
  const selectFeatures = useSelectionStore((s) => s.selectFeatures);
  const setHoverFeature = useSelectionStore((s) => s.setHoverFeature);

  const [popup, setPopup] = useState<{
    feature: GeoFeature;
    lngLat: { lng: number; lat: number };
  } | null>(null);
  const [tooltip, setTooltip] = useState<string | null>(null);

  const { bus } = useSurveyServices();

  useEffect(() => {
    const u1 = bus.subscribe("import.completed", ({ layerId }) => {
      const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
      const bounds = layer?.metadata?.stats?.bounds as
        | [number, number, number, number]
        | undefined;
      if (bounds) syncRef.current?.fitBounds(bounds);
      syncRef.current?.sync();
    });
    const u2 = bus.subscribe("map.fitBounds", ({ bounds }) => {
      syncRef.current?.fitBounds(bounds);
    });
    return () => {
      u1();
      u2();
    };
  }, [bus]);

  useEffect(() => {
    if (!containerRef.current) return;
    const controller = new MapController({
      container: containerRef.current,
      basemapId,
      initialView: useProjectStore.getState().mapView,
      showFps,
    });
    const map = controller.init();
    mapRef.current = map;
    map.addControl(new CompassControl(), "top-right");

    map.on("moveend", () => {
      const center = map.getCenter();
      const view = {
        center: [center.lng, center.lat] as [number, number],
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      };
      const prev = useProjectStore.getState().mapView;
      const unchanged =
        prev.zoom === view.zoom &&
        prev.bearing === view.bearing &&
        prev.pitch === view.pitch &&
        prev.center[0] === view.center[0] &&
        prev.center[1] === view.center[1];
      if (unchanged) return;
      useProjectStore.getState().setMapView(view);
      bus.publish("map.moved", { mapView: view });
    });

    syncRef.current = new LayerSyncController(map, {
      getLayers: () => useProjectStore.getState().layers,
      getLayerData: (id) => useFeatureStore.getState().getLayerData(id),
    });
    syncRef.current.sync();

    return () => {
      syncRef.current?.destroy();
      syncRef.current = null;
      mapRef.current = null;
      controller.destroy();
    };
  }, [basemapId, showFps, bus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const onMove = (e: maplibregl.MapMouseEvent) => {
      setPointerCoords([e.lngLat.lng, e.lngLat.lat]);
    };

    const onClick = (e: maplibregl.MapMouseEvent) => {
      const layerIds = getSurveyLayerIds(map);
      const hits = queryFeaturesAtPoint(map, e.point, layerIds);
      if (!hits.length) {
        setPopup(null);
        return;
      }
      const hit = hits[0]!;
      const layerId =
        activeLayerId ?? useProjectStore.getState().layers.find((l) => l.type === "vector")?.id;
      if (!layerId) return;
      const featureId = String(hit.id ?? hit.properties?.id ?? "");
      const stored = useFeatureStore.getState().getFeature(layerId, featureId);
      if (stored) {
        selectFeatures([featureId], selectionMode === "multi");
        setPopup({ feature: stored, lngLat: e.lngLat });
        bus.publish("feature.selected", { layerId, featureIds: [featureId] });
      }
    };

    const onHover = (e: maplibregl.MapMouseEvent) => {
      const layerIds = getSurveyLayerIds(map);
      const hits = queryFeaturesAtPoint(map, e.point, layerIds);
      if (hits[0]) {
        const id = String(hits[0].id ?? "");
        setHoverFeature(id);
        setTooltip(id);
      } else {
        setHoverFeature(null);
        setTooltip(null);
      }
    };

    const detachBox = attachBoxSelect(map, {
      onComplete: (bbox) => {
        if (selectionMode !== "box") return;
        const layerId = activeLayerId;
        if (!layerId) return;
        const data = useFeatureStore.getState().getLayerData(layerId);
        if (!data) return;
        const ids: string[] = [];
        for (const chunk of data.chunks) {
          for (const f of chunk) {
            const coords =
              f.geometry?.type === "Point" ? f.geometry.coordinates : null;
            if (!coords) continue;
            const [x, y] = coords;
            if (x >= bbox[0] && x <= bbox[2] && y >= bbox[1] && y <= bbox[3]) {
              ids.push(f.id);
            }
          }
        }
        selectFeatures(ids, true);
      },
    });

    map.on("mousemove", onMove);
    map.on("click", onClick);
    map.on("mousemove", onHover);

    return () => {
      detachBox();
      map.off("mousemove", onMove);
      map.off("click", onClick);
      map.off("mousemove", onHover);
    };
  }, [
    activeLayerId,
    selectionMode,
    selectFeatures,
    setHoverFeature,
    setPointerCoords,
    bus,
  ]);

  useEffect(() => {
    syncRef.current?.syncDebounced();
  }, [layers, featureRevision]);

  useEffect(() => {
    if (!activeLayerId) return;
    syncRef.current?.applySelectionHighlight(
      activeLayerId,
      selectedIds,
      hoverId,
    );
  }, [activeLayerId, selectedIds, hoverId]);

  useEffect(() => {
    if (!flashId || !activeLayerId || !syncRef.current) return;
    flashFeature(syncRef.current, activeLayerId, flashId);
  }, [flashId, activeLayerId]);

  return (
    <DropZone>
      <div
        ref={containerRef}
        className="relative h-full w-full min-h-[200px]"
        data-testid="map-canvas"
      >
        {tooltip && <FeatureTooltip label={tooltip} />}
        {popup && (
          <FeaturePopup feature={popup.feature} lngLat={popup.lngLat as never} />
        )}
      </div>
    </DropZone>
  );
}
