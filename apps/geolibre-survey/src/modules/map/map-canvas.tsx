import { useEffect, useRef } from "react";
import { MapController, CompassControl } from "@survey/map";
import { useAppStore, useProjectStore } from "@survey/core";
import { useSurveyServices } from "@/core/providers";
import "maplibre-gl/dist/maplibre-gl.css";

export function MapCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<MapController | null>(null);
  const mapView = useProjectStore((s) => s.mapView);
  const basemapId = useProjectStore((s) => s.settings.defaultBasemapId);
  const showFps = useAppStore((s) => s.settings.performance.showFps);
  const setPointerCoords = useAppStore((s) => s.setPointerCoords);
  const { bus } = useSurveyServices();

  useEffect(() => {
    if (!containerRef.current) return;
    const controller = new MapController({
      container: containerRef.current,
      basemapId,
      initialView: mapView,
      showFps,
    });
    const map = controller.init();
    map.addControl(new CompassControl(), "top-right");

    map.on("moveend", () => {
      const center = map.getCenter();
      const view = {
        center: [center.lng, center.lat] as [number, number],
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      };
      useProjectStore.getState().setMapView(view);
      bus.publish("map.moved", { mapView: view });
    });

    map.on("mousemove", (e) => {
      setPointerCoords([e.lngLat.lng, e.lngLat.lat]);
    });

    controllerRef.current = controller;
    return () => controller.destroy();
  }, [basemapId, showFps, bus, setPointerCoords]);

  useEffect(() => {
    controllerRef.current?.syncView(mapView);
  }, [mapView]);

  return (
    <div ref={containerRef} className="relative h-full w-full min-h-[200px]" data-testid="map-canvas" />
  );
}
