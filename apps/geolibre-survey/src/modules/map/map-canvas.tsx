import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  MapController,
  MapToolsControl,
  LayerSyncController,
  LabelController,
  hitTestFeatureAtPoint,
  attachBoxSelect,
  flashFeature,
  syncSnapOverlay,
  clearSnapOverlay,
  DeckOverlayControllerImpl,
  SceneSyncController,
  TerrainMeshSync,
  PointCloudLayerSync,
  type BasemapId,
} from "@survey/map";
import {
  useAppStore,
  getLayerLabelRules,
  useProjectStore,
  useFeatureStore,
  useSelectionStore,
  useMeasureSessionStore,
  useEditorStore,
  useSceneStore,
  useLidarStore,
  createUpdateFeatureGeometryCommand,
} from "@survey/core";
import { spatialIndex } from "@survey/spatial";
import type { SnapHit } from "@survey/snap";
import { useSurveyServices } from "@/core/providers";
import { DropZone } from "@/modules/import/drop-zone";
import { useDeckPlugins } from "@/hooks/useDeckPlugins";
import { PhotogrammetryOverlaySync } from "@survey/photogrammetry";
import { isLikelyGeographicBounds } from "@survey/lidar";
import { pick3dPoint, useMeasure3dSessionStore } from "@survey/measure3d";
import {
  registerPrintMapCapture,
  unregisterPrintMapCapture,
} from "@/modules/print/map-capture";
import {
  registerViewportCapture,
  unregisterViewportCapture,
} from "@/modules/export/viewport-capture";
import { FeaturePopup } from "@/modules/map/feature-popup";
import { FeatureTooltip } from "@/modules/map/feature-tooltip";
import type { GeoFeature } from "@survey/core";
import type { MeasurementResult } from "@survey/geometry";
import type maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export function MapCanvas() {
  useDeckPlugins();
  const { t, i18n } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const controllerRef = useRef<MapController | null>(null);
  const mapToolsRef = useRef<MapToolsControl | null>(null);
  const appliedBasemapRef = useRef<string | null>(null);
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
  const labelRef = useRef<LabelController | null>(null);
  const selectionMode = useSelectionStore((s) => s.mode);
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const hoverId = useSelectionStore((s) => s.hoverFeatureId);
  const flashId = useSelectionStore((s) => s.flashFeatureId);
  const activeLayerId = useSelectionStore((s) => s.activeLayerId);
  const selectFeatures = useSelectionStore((s) => s.selectFeatures);
  const setHoverFeature = useSelectionStore((s) => s.setHoverFeature);
  const measureTool = useMeasureSessionStore((s) => s.activeTool);
  const measurePoints = useMeasureSessionStore((s) => s.points);
  const addMeasurePoint = useMeasureSessionStore((s) => s.addPoint);
  const editTool = useEditorStore((s) => s.activeTool);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const snapModes = useEditorStore((s) => s.snapModes);
  const snapToleranceM = useEditorStore((s) => s.snapToleranceM);

  const { bus, snap, commands, scene, raster, terrain, terrainAnalysis, lidar, measure3d, photogrammetry } =
    useSurveyServices();
  const viewMode = useSceneStore((s) => s.viewMode);
  const mapView = useProjectStore((s) => s.mapView);
  const lidarClipping = useLidarStore((s) => s.clippingBox);
  const snapHitRef = useRef<SnapHit | null>(null);
  const deckRef = useRef(new DeckOverlayControllerImpl());
  const sceneSyncRef = useRef<SceneSyncController | null>(null);
  const terrainSyncRef = useRef<TerrainMeshSync | null>(null);
  const [analysisRevision, setAnalysisRevision] = useState(0);

  useEffect(() => {
    const offDone = bus.subscribe("terrain.analysis.completed", () =>
      setAnalysisRevision((n) => n + 1),
    );
    return offDone;
  }, [bus]);

  const [popup, setPopup] = useState<{
    feature: GeoFeature;
    lngLat: { lng: number; lat: number };
  } | null>(null);
  const [tooltip, setTooltip] = useState<string | null>(null);
  const [geometryOverlay, setGeometryOverlay] =
    useState<GeoJSON.FeatureCollection | null>(null);

  useEffect(() => {
    snap.configure({
      enabled: snapEnabled,
      toleranceM: snapToleranceM,
      modes: snapModes,
    });
  }, [snap, snapEnabled, snapToleranceM, snapModes]);

  useEffect(() => {
    const snapshots = layers
      .filter((l) => l.type === "vector")
      .map((l) => {
        const data = useFeatureStore.getState().getLayerData(l.id);
        return {
          layerId: l.id,
          features: data ? data.chunks.flat() : [],
          revision: data?.revision ?? 0,
          editable: true,
        };
      });
    void snap.rebuildIndex(snapshots);
  }, [layers, featureRevision, snap]);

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
    const u3 = bus.subscribe("cad.import.completed", () => {
      syncRef.current?.sync();
      const vectorLayers = useProjectStore
        .getState()
        .layers.filter((l) => l.type === "vector");
      const latest = vectorLayers.at(-1);
      const bounds = latest?.metadata?.stats?.bounds as
        | [number, number, number, number]
        | undefined;
      if (bounds) syncRef.current?.fitBounds(bounds);
    });
    const u4 = bus.subscribe("layer.added", () => {
      syncRef.current?.syncDebounced();
    });
    const u5 = bus.subscribe("labels.rules-changed", () => {
      syncRef.current?.syncDebounced();
      const map = mapRef.current;
      if (map && labelRef.current) {
        const layers = useProjectStore.getState().layers;
        const allRules = layers.flatMap((l) => getLayerLabelRules(l.metadata));
        labelRef.current.setRules(allRules);
        labelRef.current.syncMap(map, layers, map.getZoom());
      }
    });
    const u6 = bus.subscribe("lidar.load.completed", ({ layerId }) => {
      const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
      const bounds = (layer?.metadata as { bounds?: number[] } | undefined)?.bounds;
      if (bounds && isLikelyGeographicBounds(bounds)) {
        syncRef.current?.fitBounds([
          bounds[0]!,
          bounds[1]!,
          bounds[3]!,
          bounds[4]!,
        ]);
      }
    });
    const u7 = bus.subscribe("project.featuresRestored", () => {
      syncRef.current?.sync();
      const vectorLayers = useProjectStore
        .getState()
        .layers.filter((l) => l.type === "vector");
      for (const layer of vectorLayers) {
        const bounds = layer.metadata?.stats?.bounds as
          | [number, number, number, number]
          | undefined;
        if (bounds) {
          syncRef.current?.fitBounds(bounds);
          break;
        }
      }
    });
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
    };
  }, [bus]);

  useEffect(() => {
    return bus.subscribe("geometry.completed", ({ result }) => {
      const r = result as MeasurementResult | undefined;
      if (!r?.geometry) return;
      setGeometryOverlay({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: { op: r.op },
            geometry: r.geometry,
          },
        ],
      });
    });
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
    controllerRef.current = controller;
    appliedBasemapRef.current = basemapId;
    const mapTools = new MapToolsControl({
      getActiveId: () => useProjectStore.getState().settings.defaultBasemapId,
      onSelect: (id: BasemapId) => {
        useProjectStore.getState().setSettings({ defaultBasemapId: id });
      },
      getLabel: (key) => t(key),
    });
    map.addControl(mapTools, "top-right");
    mapToolsRef.current = mapTools;
    scene.bindMap(map);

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
    labelRef.current = new LabelController();
    syncRef.current.sync();
    labelRef.current.syncMap(
      map,
      useProjectStore.getState().layers,
      map.getZoom(),
    );

    registerPrintMapCapture(async (frame) => {
      map.jumpTo({
        center: frame.center,
        zoom: frame.zoom,
        bearing: frame.rotation ?? 0,
        pitch: 0,
      });
      await new Promise<void>((resolve) => {
        if (map.isStyleLoaded() && !map.isMoving()) resolve();
        else map.once("idle", () => resolve());
      });
      return map.getCanvas().toDataURL("image/png");
    });

    registerViewportCapture(async () => {
      await new Promise<void>((resolve) => {
        if (map.isStyleLoaded() && !map.isMoving()) resolve();
        else map.once("idle", () => resolve());
      });
      return map.getCanvas().toDataURL("image/png");
    });

    return () => {
      scene.unbindMap();
      sceneSyncRef.current?.clear();
      sceneSyncRef.current = null;
      deckRef.current.unmount();
      unregisterPrintMapCapture();
      unregisterViewportCapture();
      labelRef.current?.destroy(map);
      labelRef.current = null;
      syncRef.current?.destroy();
      syncRef.current = null;
      mapToolsRef.current = null;
      controllerRef.current = null;
      appliedBasemapRef.current = null;
      mapRef.current = null;
      controller.destroy();
    };
  }, [showFps, bus, scene, t]);

  useEffect(() => {
    const map = mapRef.current;
    const controller = controllerRef.current;
    if (!map || !controller) return;
    if (appliedBasemapRef.current === basemapId) {
      mapToolsRef.current?.setActiveId(basemapId);
      return;
    }
    appliedBasemapRef.current = basemapId;
    mapToolsRef.current?.setActiveId(basemapId);

    const resync = () => {
      syncRef.current?.sync();
      labelRef.current?.syncMap(
        map,
        useProjectStore.getState().layers,
        map.getZoom(),
      );
      terrainSyncRef.current?.sync(
        useProjectStore.getState().layers,
        useSceneStore.getState().viewMode,
      );
      const sceneState = useSceneStore.getState();
      scene.setLighting(sceneState.lightingEnabled);
      scene.setFog(sceneState.fogEnabled, sceneState.fogDensity);
    };
    map.once("style.load", resync);
    controller.setBasemap(basemapId);
  }, [basemapId, scene]);

  useEffect(() => {
    mapToolsRef.current?.refreshLabels((key) => t(key));
    mapToolsRef.current?.setActiveId(
      useProjectStore.getState().settings.defaultBasemapId,
    );
  }, [t, i18n.language]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const deck = deckRef.current;
    const syncDeck = () => {
      if (viewMode === "3d") {
        void deck.mount(map);
      } else {
        deck.unmount();
      }
    };
    if (map.isStyleLoaded()) {
      syncDeck();
    } else {
      map.once("load", syncDeck);
    }
    return () => {
      map.off("load", syncDeck);
      deck.unmount();
    };
  }, [viewMode]);

  useEffect(() => {
    const map = mapRef.current;
    const deck = deckRef.current;
    if (!map || viewMode !== "3d" || !deck.mounted) {
      sceneSyncRef.current?.clear();
      return;
    }
    if (!sceneSyncRef.current) {
      sceneSyncRef.current = new SceneSyncController(map, {
        getLayers: () => useProjectStore.getState().layers,
        raster,
        deck,
        getTerrainAnalysisOverlays: () => terrainAnalysis.getActiveOverlays(),
      });
    }
    const pointCloudSync = new PointCloudLayerSync({
      getLayers: () => useProjectStore.getState().layers,
      lidar,
      viewMode,
      zoom: mapView.zoom,
      pitch: mapView.pitch,
      center: mapView.center,
      globalClippingBox: lidarClipping,
    });
    const pcLayers = pointCloudSync.buildLayers();
    const photoSync = new PhotogrammetryOverlaySync({
      getLayers: () => useProjectStore.getState().layers,
      engine: photogrammetry,
    });
    const photoLayers = photoSync.buildDeckLayers();
    void sceneSyncRef.current.sync([...pcLayers, ...photoLayers]);
  }, [
    layers,
    viewMode,
    raster,
    terrainAnalysis,
    lidar,
    photogrammetry,
    lidarClipping,
    mapView.zoom,
    mapView.pitch,
    mapView.center,
    featureRevision,
    analysisRevision,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!terrainSyncRef.current) {
      terrainSyncRef.current = new TerrainMeshSync(map, terrain);
    }
    terrainSyncRef.current.sync(layers, viewMode);
  }, [layers, viewMode, terrain, featureRevision]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const photoSync = new PhotogrammetryOverlaySync({
      getLayers: () => useProjectStore.getState().layers,
      engine: photogrammetry,
    });
    const sync = () => {
      if (map.isStyleLoaded()) photoSync.syncMapLibre(map);
    };
    sync();
    const offImport = bus.subscribe("photogrammetry.imported", sync);
    const offVis = bus.subscribe("photogrammetry.visibility", sync);
    map.on("load", sync);
    return () => {
      offImport();
      offVis();
      map.off("load", sync);
      if (mapRef.current) photoSync.clearMapLibre(map);
    };
  }, [layers, photogrammetry, bus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const onMove = (e: maplibregl.MapMouseEvent) => {
      let lng = e.lngLat.lng;
      let lat = e.lngLat.lat;
      const snapActive =
        snapEnabled && (editTool != null || useMeasureSessionStore.getState().activeTool);
      if (snapActive) {
        const hit = snap.hitTest([lng, lat], { activeModes: snapModes });
        snapHitRef.current = hit;
        if (hit) {
          lng = hit.position[0]!;
          lat = hit.position[1]!;
        }
        const guides = snap.getGuides([lng, lat], hit);
        syncSnapOverlay(map, guides);
      } else {
        snapHitRef.current = null;
        clearSnapOverlay(map);
      }
      setPointerCoords([lng, lat]);
    };

    const runEditAtClick = async (lngLat: maplibregl.LngLat, screenPoint: [number, number]) => {
      const tool = useEditorStore.getState().activeTool;
      if (tool !== "trim" && tool !== "extend") return;
      const layerId =
        activeLayerId ??
        useProjectStore.getState().layers.find((l) => l.type === "vector")?.id;
      if (!layerId) return;

      const features = useFeatureStore.getState().getFeaturePage(layerId, 0, 10_000);
      const lines = features.filter((f) => f.geometry?.type === "LineString");
      const hitId = hitTestFeatureAtPoint(map, layerId, lngLat, screenPoint);
      const selected = useSelectionStore.getState().selectedFeatureIds[0];
      const target =
        lines.find((f) => f.id === hitId) ?? lines.find((f) => f.id === selected);
      const cutter = lines.find((f) => f.id !== target?.id);
      if (
        !target?.geometry ||
        target.geometry.type !== "LineString" ||
        !cutter?.geometry ||
        cutter.geometry.type !== "LineString"
      ) {
        return;
      }

      const pick: GeoJSON.Position = [lngLat.lng, lngLat.lat];
      const nextGeometry =
        tool === "trim"
          ? trimLine(target.geometry, cutter.geometry, pick)
          : extendLine(target.geometry, cutter.geometry, pick);
      const next = { ...target, geometry: nextGeometry };
      await commands.execute(
        createUpdateFeatureGeometryCommand(layerId, target.id, target, next),
      );
      syncRef.current?.syncDebounced();
    };

    const onClick = async (e: maplibregl.MapMouseEvent) => {
      const measure3dTool = useMeasure3dSessionStore.getState().activeTool;
      if (measure3dTool && mapRef.current) {
        const terrainLayer = useProjectStore
          .getState()
          .layers.find((l) => l.type === "terrain");
        const engineId = (
          terrainLayer?.metadata as { terrainSourceId?: string } | undefined
        )?.terrainSourceId;
        const pt = await pick3dPoint(
          {
            map: mapRef.current,
            deck: deckRef.current,
            sampleElevation: engineId
              ? (lngLat) => terrain.sampleElevation(engineId, lngLat)
              : undefined,
          },
          e.point.x,
          e.point.y,
        );
        if (pt) {
          useMeasure3dSessionStore.getState().addPoint(pt);
          measure3d.addPoint(pt);
        }
        setPopup(null);
        return;
      }

      const measureActive = useMeasureSessionStore.getState().activeTool;
      if (measureActive) {
        const hit = snapHitRef.current;
        const pt: [number, number] = hit
          ? [hit.position[0]!, hit.position[1]!]
          : [e.lngLat.lng, e.lngLat.lat];
        addMeasurePoint(pt);
        setPopup(null);
        return;
      }

      const editActive = useEditorStore.getState().activeTool;
      if (editActive === "trim" || editActive === "extend") {
        await runEditAtClick(e.lngLat, [e.point.x, e.point.y]);
        return;
      }

      const layerId =
        activeLayerId ??
        useProjectStore.getState().layers.find((l) => l.type === "vector")?.id;
      if (!layerId) {
        setPopup(null);
        return;
      }

      const featureId = hitTestFeatureAtPoint(
        map,
        layerId,
        e.lngLat,
        e.point,
      );
      if (!featureId) {
        setPopup(null);
        return;
      }

      const stored = useFeatureStore.getState().getFeature(layerId, featureId);
      if (stored) {
        selectFeatures([featureId], selectionMode === "multi");
        setPopup({ feature: stored, lngLat: e.lngLat });
        bus.publish("feature.selected", { layerId, featureIds: [featureId] });
      }
    };

    const onHover = (e: maplibregl.MapMouseEvent) => {
      const layerId =
        activeLayerId ??
        useProjectStore.getState().layers.find((l) => l.type === "vector")?.id;
      if (!layerId) {
        setHoverFeature(null);
        setTooltip(null);
        return;
      }

      const featureId = hitTestFeatureAtPoint(
        map,
        layerId,
        e.lngLat,
        e.point,
      );
      if (featureId) {
        setHoverFeature(featureId);
        setTooltip(featureId);
      } else {
        setHoverFeature(null);
        setTooltip(null);
      }
    };

    const detachBox = attachBoxSelect(map, {
      canStart: () => useSelectionStore.getState().mode === "box",
      onComplete: (bbox) => {
        if (selectionMode !== "box") return;
        const layerId =
          activeLayerId ??
          useProjectStore.getState().layers.find((l) => l.type === "vector")?.id;
        if (!layerId) return;
        const ids = spatialIndex.queryBBox(layerId, bbox);
        selectFeatures(ids, false);
        if (ids.length) {
          bus.publish("feature.selected", { layerId, featureIds: ids });
        }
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
    addMeasurePoint,
    editTool,
    snapEnabled,
    snapModes,
    snap,
    measure3d,
    terrain,
  ]);

  useEffect(() => {
    syncRef.current?.syncDebounced();
    const map = mapRef.current;
    if (map && labelRef.current) {
      const allRules = layers.flatMap((l) => getLayerLabelRules(l.metadata));
      labelRef.current.setRules(allRules);
      labelRef.current.syncMap(map, layers, map.getZoom());
    }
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

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const sourceId = "survey-geometry-overlay";
    const lineId = "survey-geometry-overlay-line";
    const fillId = "survey-geometry-overlay-fill";
    const circleId = "survey-geometry-overlay-circle";

    const removeOverlay = () => {
      for (const id of [circleId, fillId, lineId]) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      if (map.getSource(sourceId)) map.removeSource(sourceId);
    };

    if (!geometryOverlay) {
      removeOverlay();
      return;
    }

    const existing = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
    if (existing) {
      existing.setData(geometryOverlay);
      return;
    }

    map.addSource(sourceId, { type: "geojson", data: geometryOverlay });
    map.addLayer({
      id: fillId,
      type: "fill",
      source: sourceId,
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "fill-color": "#f59e0b", "fill-opacity": 0.25 },
    });
    map.addLayer({
      id: lineId,
      type: "line",
      source: sourceId,
      filter: ["any", ["==", ["geometry-type"], "LineString"], ["==", ["geometry-type"], "Polygon"]],
      paint: { "line-color": "#f59e0b", "line-width": 2 },
    });
    map.addLayer({
      id: circleId,
      type: "circle",
      source: sourceId,
      filter: ["==", ["geometry-type"], "Point"],
      paint: { "circle-radius": 6, "circle-color": "#f59e0b" },
    });

    return () => {
      removeOverlay();
    };
  }, [geometryOverlay]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !measureTool || !measurePoints.length) {
      const map0 = mapRef.current;
      if (map0) {
        for (const id of [
          "survey-measure-circle",
          "survey-measure-line",
          "survey-measure-fill",
        ]) {
          if (map0.getLayer(id)) map0.removeLayer(id);
        }
        if (map0.getSource("survey-measure")) map0.removeSource("survey-measure");
      }
      return;
    }

    const sourceId = "survey-measure";
    const features: GeoJSON.Feature[] = measurePoints.map((p, i) => ({
      type: "Feature",
      properties: { kind: "point", index: i },
      geometry: { type: "Point", coordinates: p },
    }));

    if (measurePoints.length >= 2) {
      features.push({
        type: "Feature",
        properties: { kind: "line" },
        geometry: { type: "LineString", coordinates: measurePoints },
      });
    }

    if (measureTool === "area" && measurePoints.length >= 3) {
      features.push({
        type: "Feature",
        properties: { kind: "area" },
        geometry: {
          type: "Polygon",
          coordinates: [[...measurePoints, measurePoints[0]!]],
        },
      });
    }

    const data: GeoJSON.FeatureCollection = { type: "FeatureCollection", features };
    const existing = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
    if (existing) {
      existing.setData(data);
      return;
    }

    map.addSource(sourceId, { type: "geojson", data });
    map.addLayer({
      id: "survey-measure-fill",
      type: "fill",
      source: sourceId,
      filter: ["==", ["get", "kind"], "area"],
      paint: { "fill-color": "#22c55e", "fill-opacity": 0.2 },
    });
    map.addLayer({
      id: "survey-measure-line",
      type: "line",
      source: sourceId,
      filter: ["==", ["get", "kind"], "line"],
      paint: { "line-color": "#22c55e", "line-width": 2, "line-dasharray": [2, 1] },
    });
    map.addLayer({
      id: "survey-measure-circle",
      type: "circle",
      source: sourceId,
      filter: ["==", ["get", "kind"], "point"],
      paint: { "circle-radius": 5, "circle-color": "#16a34a", "circle-stroke-width": 1, "circle-stroke-color": "#fff" },
    });

    return () => {
      for (const id of ["survey-measure-circle", "survey-measure-line", "survey-measure-fill"]) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      if (map.getSource(sourceId)) map.removeSource(sourceId);
    };
  }, [measureTool, measurePoints]);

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
