import {
  bindLiveProjectStore,
  CommandBus,
  createEventBus,
  engineRegistry,
  useAppStore,
  useDuckdbStore,
  useProcessingStore,
  useProjectStore,
} from "@survey/core";
import { createCoordsStack } from "@survey/coords";
import { createGeometryStack } from "@survey/geometry";
import { createValidationStack } from "@survey/validate";
import { createDuckdbStack, ensureLayerDuckdbTable } from "@survey/duckdb";
import { createExportStack } from "@survey/export";
import { createCadStack } from "@survey/cad";
import type { ExportFormat } from "@survey/export";
import {
  createBuiltinImporters,
  ImportManager,
  ImporterRegistry,
  enableMainThreadParseGuard,
} from "@survey/import";
import { PluginRegistry } from "@survey/plugins";
import { WorkerManager } from "@survey/workers";
import { helloSurveyPlugin } from "@/plugins/hello-survey";
import { helloImportPlugin } from "@/plugins/hello-import";
import { IMPORT_WORKER_URLS } from "@/workers/import-bundles";
import { PROCESSING_WORKER_URLS } from "@/workers/processing-bundles";
import { configureWorkerPool } from "@/workers/pool/worker-pool";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
  cad: ReturnType<typeof createCadStack>["engine"];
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

    for (const type of ["coordinate", "lidar", "raster"] as const) {
      workers.register(type, STUB_WORKER);
    }

    engineRegistry.setCogo({
      run: async () => {
        throw new Error("CogoEngine pending US3");
      },
      validate: async () => ({ valid: false, errors: [] }),
    });
    engineRegistry.setTopology({
      run: async () => {
        throw new Error("TopologyEngine pending US6");
      },
    });
    engineRegistry.setSnap({
      hitTest: async () => null,
      rebuildIndex: async () => {},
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
      exportDxf: async () => {
        throw new Error("CadEngine: DXF export pending US2");
      },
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
      cad: cad.engine,
    };
  }, []);

  const pluginsLoadedRef = useRef(false);

  useEffect(() => {
    if (pluginsLoadedRef.current) return;
    pluginsLoadedRef.current = true;
    void services.plugins.load([helloSurveyPlugin, helloImportPlugin]).then(() => {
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

  return (
    <QueryClientProvider client={queryClient}>
      <ServicesContext.Provider value={services}>
        {children}
      </ServicesContext.Provider>
    </QueryClientProvider>
  );
}
