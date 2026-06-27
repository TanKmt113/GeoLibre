import {
  bindLiveProjectStore,
  CommandBus,
  createEventBus,
  engineRegistry,
  useAppStore,
  useDuckdbStore,
  useFeatureStore,
  useCogoStore,
  useProcessingStore,
  useProjectStore,
  useMeasurementStore,
} from "@survey/core";
import { createCoordsStack } from "@survey/coords";
import { runCogoOp } from "@survey/cogo";
import type { CogoResult } from "@survey/cogo";
import { createGeometryStack } from "@survey/geometry";
import { createValidationStack } from "@survey/validate";
import { createDuckdbStack, ensureLayerDuckdbTable } from "@survey/duckdb";
import { createExportStack, createExport3dStack } from "@survey/export";
import type { Export3DEngine } from "@survey/export";
import { createCadStack } from "@survey/cad";
import { createCogoStack } from "@survey/cogo";
import { createTopologyStack } from "@survey/topology";
import { createSnapStack } from "@survey/snap";
import { createSceneStack } from "@survey/scene";
import type { SceneEngine } from "@survey/scene";
import { createRasterStack } from "@survey/raster";
import type { RasterEngine } from "@survey/raster";
import { createGpuStack } from "@survey/gpu";
import type { GpuStack } from "@survey/gpu";
import type { CacheManager } from "@survey/cache";
import type { TileScheduler } from "@survey/tiles";
import { createTerrainStack, createTerrainAnalysisStack } from "@survey/terrain";
import type { TerrainEngine, TerrainAnalysisEngine } from "@survey/terrain";
import { createLidarStack } from "@survey/lidar";
import type { LidarEngine } from "@survey/lidar";
import { createMeasure3dStack } from "@survey/measure3d";
import type { Measure3DEngine } from "@survey/measure3d";
import { createPhotogrammetryStack } from "@survey/photogrammetry";
import type { PhotogrammetryEngine } from "@survey/photogrammetry";
import { createPrintStack } from "@survey/print";
import { createReportStack } from "@survey/reports";
import type { ExportFormat } from "@survey/export";
import { captureMapForPrint } from "@/modules/print/map-capture";
import { captureViewportDataUrl } from "@/modules/export/viewport-capture";
import {
  createBuiltinImporters,
  ImportManager,
  ImporterRegistry,
  enableMainThreadParseGuard,
} from "@survey/import";
import { PluginRegistry, syncPluginSymbolsFromRegistry } from "@survey/plugins";
import { WorkerManager } from "@survey/workers";
import { helloSurveyPlugin } from "@/plugins/hello-survey";
import { helloImportPlugin } from "@/plugins/hello-import";
import { IMPORT_WORKER_URLS } from "@/workers/import-bundles";
import { PROCESSING_WORKER_URLS } from "@/workers/processing-bundles";
import { persistProjectLayerFeatures } from "@/modules/project/persist-layer-features";
import { configureWorkerPool } from "@/workers/pool/worker-pool";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  pointCloudLayerStub,
  rasterServiceStub,
} from "@survey/core";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface SurveyServices {
  bus: ReturnType<typeof createEventBus>;
  commands: CommandBus;
  workers: WorkerManager;
  plugins: PluginRegistry;
  importManager: ImportManager;
  importerRegistry: ImporterRegistry;
  duckdb: ReturnType<typeof createDuckdbStack>;
  coords: ReturnType<typeof createCoordsStack>;
  geometry: ReturnType<typeof createGeometryStack>["engine"];
  validation: ReturnType<typeof createValidationStack>["engine"];
  export: ReturnType<typeof createExportStack>["engine"];
  export3d: Export3DEngine;
  cad: ReturnType<typeof createCadStack>["engine"];
  dwgRegistry: ReturnType<typeof createCadStack>["dwgRegistry"];
  stubs: {
    pointCloud: typeof pointCloudLayerStub;
    raster: typeof rasterServiceStub;
  };
  cogo: ReturnType<typeof createCogoStack>["engine"];
  topology: ReturnType<typeof createTopologyStack>["engine"];
  snap: ReturnType<typeof createSnapStack>["engine"];
  scene: SceneEngine;
  raster: RasterEngine;
  rasterCache: CacheManager;
  tileScheduler: TileScheduler;
  gpu: GpuStack;
  terrain: TerrainEngine;
  terrainAnalysis: TerrainAnalysisEngine;
  lidar: LidarEngine;
  measure3d: Measure3DEngine;
  photogrammetry: PhotogrammetryEngine;
  print: ReturnType<typeof createPrintStack>;
  reports: ReturnType<typeof createReportStack>;
}

const ServicesContext = createContext<SurveyServices | null>(null);

export function useSurveyServices(): SurveyServices {
  const ctx = useContext(ServicesContext);
  if (!ctx) throw new Error("useSurveyServices outside provider");
  return ctx;
}

const queryClient = new QueryClient();
const STUB_WORKER = new URL("../workers/stub-worker.ts", import.meta.url).href;

export function Providers({ children }: { children: ReactNode }) {
  const services = useMemo(() => {
    const bus = createEventBus();
    bindLiveProjectStore(() => useProjectStore.getState());

    const commands = new CommandBus({
      bus,
      applyMutation: (fn) => fn(),
    });

    const workers = new WorkerManager(bus);
    configureWorkerPool(workers);

    workers.register("duckdb", PROCESSING_WORKER_URLS.duckdb);
    workers.register("transform", PROCESSING_WORKER_URLS.transform);
    workers.register("geometry", PROCESSING_WORKER_URLS.geometry);
    workers.register("export", PROCESSING_WORKER_URLS.export);
    workers.register("validate", PROCESSING_WORKER_URLS.validate);
    workers.register("cad", PROCESSING_WORKER_URLS.cad);
    workers.register("cogo", PROCESSING_WORKER_URLS.cogo);
    workers.register("topology", PROCESSING_WORKER_URLS.topology);
    workers.register("lidar", PROCESSING_WORKER_URLS.lidar);
    workers.register("raster", PROCESSING_WORKER_URLS.raster);
    workers.register("terrain", PROCESSING_WORKER_URLS.terrain);
    workers.register("terrain-analysis", PROCESSING_WORKER_URLS.terrainAnalysis);

    for (const type of ["coordinate"] as const) {
      workers.register(type, STUB_WORKER);
    }

    const cogoStack = createCogoStack(workers, bus);
    engineRegistry.setCogo({
      run: (op, input) => cogoStack.engine.run(op as never, input),
      validate: (op, input) =>
        Promise.resolve(cogoStack.engine.validate(op as never, input)),
    });

    const topologyStack = createTopologyStack(workers, bus);
    engineRegistry.setTopology({
      run: (op, input) => topologyStack.engine.run(op as never, input),
    });

    const snapStack = createSnapStack(workers, bus);
    engineRegistry.setSnap({
      hitTest: async (cursor, context) =>
        snapStack.engine.hitTest(cursor as [number, number], context as never),
      rebuildIndex: (layers) => snapStack.engine.rebuildIndex(layers as never),
    });

    const sceneStack = createSceneStack(bus);
    engineRegistry.setScene({
      getViewMode: () => sceneStack.engine.getViewMode(),
      setViewMode: (mode) => sceneStack.engine.setViewMode(mode as never),
    });

    const rasterStack = createRasterStack(bus);
    const gpuStack = createGpuStack();
    engineRegistry.setRaster({
      open: (uri) => rasterStack.engine.open(uri as string | File),
      readTile: (sourceId, z, x, y) =>
        rasterStack.engine.readTile(
          sourceId,
          z as number,
          x as number,
          y as number,
        ),
      close: (sourceId) => rasterStack.engine.close(sourceId),
    });

    const terrainStack = createTerrainStack(bus);
    const terrainAnalysisStack = createTerrainAnalysisStack(
      bus,
      terrainStack.engine,
      PROCESSING_WORKER_URLS.terrainAnalysis,
    );
    engineRegistry.setTerrain({
      open: (request) =>
        terrainStack.engine.open(request as { uri: string | File; name?: string }),
      sampleElevation: (layerId, lngLat) =>
        terrainStack.engine.sampleElevation(
          layerId,
          lngLat as [number, number],
        ),
    });

    const lidarStack = createLidarStack(bus);
    engineRegistry.setLidar({
      probe: (source) => lidarStack.engine.probe(source as string | File),
      open: (request) =>
        lidarStack.engine.open(request as Parameters<typeof lidarStack.engine.open>[0]),
      cancel: (datasetId) => lidarStack.engine.cancel(datasetId),
    });

    const measure3dStack = createMeasure3dStack(bus);
    const photogrammetryStack = createPhotogrammetryStack(bus);

    const export3dStack = createExport3dStack({
      bus,
      captureViewport: () => captureViewportDataUrl(),
      resolveGeoTiffRaster: (projectLayerId) => {
        const layer = useProjectStore
          .getState()
          .layers.find((l) => l.id === projectLayerId);
        if (!layer) return null;
        if (layer.type === "terrain") {
          const terrainSourceId = (
            layer.metadata as { terrainSourceId?: string } | undefined
          )?.terrainSourceId;
          if (!terrainSourceId) return null;
          const grid = terrainStack.engine.getGrid(terrainSourceId);
          if (!grid) return null;
          return {
            width: grid.width,
            height: grid.height,
            values: grid.elevations,
            originX: grid.originX,
            originY: grid.originY,
            resX: grid.resX,
            resY: grid.resY,
            nodata: grid.nodata,
          };
        }
        const overlay = terrainAnalysisStack.engine
          .getActiveOverlays()
          .find((o) => o.id === projectLayerId);
        if (!overlay) return null;
        const pixels = overlay.width * overlay.height;
        const values = new Float32Array(pixels);
        for (let i = 0; i < pixels; i++) {
          values[i] = overlay.rgba[i * 4]! > 0 ? 1 : 0;
        }
        const [west, south, east, north] = overlay.bounds;
        return {
          width: overlay.width,
          height: overlay.height,
          values,
          originX: west,
          originY: north,
          resX: (east - west) / overlay.width,
          resY: (north - south) / overlay.height,
          nodata: null,
        };
      },
      getMeasurement: (id) =>
        useMeasurementStore.getState().measurements.find((m) => m.id === id) ?? null,
    });

    const duckdb = createDuckdbStack(workers, bus);
    engineRegistry.setDuckdb(duckdb.db);

    const coords = createCoordsStack(workers, bus);
    engineRegistry.setCoords(coords.engine);

    const cad = createCadStack(workers, bus, {
      commands,
      databaseManager: duckdb.db,
      crsDetector: coords.detector,
      transformer: coords.transformer,
    });
    engineRegistry.setCad({
      importDxf: (buffer, opts) =>
        cad.engine.importDxf(buffer, {
          fileName: "drawing.dxf",
          ...(opts ?? {}),
        }),
      exportDxf: (request) =>
        cad.engine.exportDxf(
          request as Parameters<typeof cad.engine.exportDxf>[0],
        ),
      probeDxf: (buffer) => cad.engine.probeDxf(buffer),
    });

    const geometryStack = createGeometryStack(workers, bus);
    engineRegistry.setGeometry(geometryStack.engine);

    const validationStack = createValidationStack(workers, bus);

    const exportStack = createExportStack(
      {
        workers,
        bus,
        queryRows: async (sql) => {
          const result = await duckdb.query.query<Record<string, unknown>>(sql);
          return result.rows;
        },
        resolveTableId: (layerId) =>
          useDuckdbStore.getState().getTableByLayer(layerId)?.tableId,
        ensureTable: async (layerId) => {
          const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
          const sourceFormat =
            (layer?.metadata?.source as { formatId?: string } | undefined)?.formatId ??
            "geojson";
          return ensureLayerDuckdbTable(duckdb.db, layerId, sourceFormat);
        },
        exportDxf: async (state) => {
          const layer = useProjectStore
            .getState()
            .layers.find((l) => l.id === state.layerId);
          const nativeCrs =
            (layer?.metadata as { nativeCrs?: string } | undefined)?.nativeCrs ??
            "vn2000-ha-noi-3";

          let scope = state.scope === "filtered" ? "all" : state.scope;
          let selectedFeatureIds = state.selectedFeatureIds;
          if (state.scope === "filtered" && state.querySql) {
            const filtered = await duckdb.query.query<Record<string, unknown>>(
              state.querySql,
            );
            selectedFeatureIds = filtered.rows
              .map((row) => row.__feature_id)
              .filter((id): id is string => typeof id === "string");
            scope = "selected";
          }

          const buffer = await cad.engine.exportDxf({
            layerIds: [state.layerId],
            crs: nativeCrs,
            scope,
            selectedFeatureIds,
            metricUnits: true,
          });
          const fileName = state.fileName.toLowerCase().endsWith(".dxf")
            ? state.fileName
            : `${state.fileName}.dxf`;
          return {
            fileName,
            mimeType: "application/dxf",
            data: new Uint8Array(buffer),
          };
        },
      },
      bus,
    );
    engineRegistry.setExport({
      exportLayer: async (_jobId, layerId, format, scope, sql) => {
        const jobId = await exportStack.engine.startExport({
          layerId,
          format: format as ExportFormat,
          scope,
          fileName: `export-${layerId}`,
          includeGeometry: true,
          querySql: sql,
        });
        const job = useProcessingStore.getState().exports.get(jobId);
        return {
          fileName: job?.fileName ?? `export-${layerId}`,
          blob: new Blob(),
        };
      },
    });

    enableMainThreadParseGuard();
    workers.registerImportWorker("geojson", IMPORT_WORKER_URLS.geojson);
    workers.registerImportWorker("csv", IMPORT_WORKER_URLS.csv);
    workers.registerImportWorker("excel", IMPORT_WORKER_URLS.excel);
    workers.registerImportWorker("kml", IMPORT_WORKER_URLS.kml);
    workers.registerImportWorker("gpx", IMPORT_WORKER_URLS.gpx);
    workers.registerImportWorker("topojson", IMPORT_WORKER_URLS.topojson);
    workers.registerImportWorker("shapefile", IMPORT_WORKER_URLS.shapefile);

    const importWorkerUrls = { ...IMPORT_WORKER_URLS };

    const importerRegistry = new ImporterRegistry();
    for (const imp of createBuiltinImporters(importWorkerUrls)) {
      importerRegistry.register(imp);
    }

    const importManager = new ImportManager({
      registry: importerRegistry,
      workers,
      bus,
      commands,
      databaseManager: duckdb.db,
      crsDetector: coords.detector,
    });

    const plugins = new PluginRegistry(bus, commands);

    const printStack = createPrintStack(bus, {
      getLayouts: () => useProjectStore.getState().printLayouts as never,
      setLayouts: (layouts) =>
        useProjectStore.getState().setPrintLayouts(layouts as never),
      getLayers: () => useProjectStore.getState().layers,
      captureMap: captureMapForPrint,
    });

    const reportStack = createReportStack(bus, {
      getFeatures: (layerIds) => {
        const features = [];
        for (const layerId of layerIds) {
          features.push(
            ...useFeatureStore.getState().getFeaturePage(layerId, 0, 100_000),
          );
        }
        return features;
      },
      getCogoResult: (jobId) => {
        const job = useCogoStore.getState().getJob(jobId);
        return job?.result as CogoResult | undefined;
      },
      runTraverseFromInput: (input) => runCogoOp("traverse", input),
      getPluginTemplates: () =>
        plugins.getContributions().reportTemplates.map((t) => ({
          id: t.id,
          label: t.label,
          type: t.type as never,
          render: (request, data) => t.render(request, data),
        })),
      crsDisplay: "VN-2000",
      onReportQueued: (job) => {
        useProcessingStore.getState().upsertReport({
          id: job.id,
          type: job.type,
          format: job.format,
          status: "running",
          progress: 0,
          rowCount: job.rowCount,
        });
      },
    });

    return {
      bus,
      commands,
      workers,
      plugins,
      importManager,
      importerRegistry,
      duckdb,
      coords,
      geometry: geometryStack.engine,
      validation: validationStack.engine,
      export: exportStack.engine,
      export3d: export3dStack.engine,
      cad: cad.engine,
      dwgRegistry: cad.dwgRegistry,
      stubs: {
        pointCloud: pointCloudLayerStub,
        raster: rasterServiceStub,
      },
      cogo: cogoStack.engine,
      topology: topologyStack.engine,
      snap: snapStack.engine,
      scene: sceneStack.engine,
      raster: rasterStack.engine,
      rasterCache: rasterStack.cache,
      tileScheduler: rasterStack.scheduler,
      gpu: gpuStack,
      terrain: terrainStack.engine,
      terrainAnalysis: terrainAnalysisStack.engine,
      lidar: lidarStack.engine,
      measure3d: measure3dStack.engine,
      photogrammetry: photogrammetryStack.engine,
      print: printStack,
      reports: reportStack,
    };
  }, []);

  const pluginsLoadedRef = useRef(false);

  useEffect(() => {
    if (pluginsLoadedRef.current) return;
    pluginsLoadedRef.current = true;
    void services.plugins.load([helloSurveyPlugin, helloImportPlugin]).then(() => {
      syncPluginSymbolsFromRegistry(services.plugins);
      for (const imp of services.plugins.getContributions().importers) {
        services.importerRegistry.register(imp);
        if (imp.workerUrl) {
          services.workers.registerImportWorker(imp.id, imp.workerUrl);
        }
      }
    });
  }, [services.plugins]);

  useEffect(() => {
    let prevTheme = useAppStore.getState().settings.theme;
    document.documentElement.setAttribute("data-theme", prevTheme);
    return useAppStore.subscribe((state) => {
      const next = state.settings.theme;
      if (next === prevTheme) return;
      prevTheme = next;
      document.documentElement.setAttribute("data-theme", next);
    });
  }, []);

  const [, setTick] = useState(0);
  useEffect(() => {
    return services.plugins.subscribe(() => setTick((n) => n + 1));
  }, [services.plugins]);

  useEffect(() => {
    const persist = () => {
      void persistProjectLayerFeatures();
    };
    const u1 = services.bus.subscribe("import.completed", persist);
    const u2 = services.bus.subscribe("cad.import.completed", persist);
    return () => {
      u1();
      u2();
    };
  }, [services.bus]);

  return (
    <QueryClientProvider client={queryClient}>
      <ServicesContext.Provider value={services}>
        {children}
      </ServicesContext.Provider>
    </QueryClientProvider>
  );
}
