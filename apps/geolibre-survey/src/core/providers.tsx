import {
  bindLiveProjectStore,
  CommandBus,
  createEventBus,
  useAppStore,
  useProjectStore,
} from "@survey/core";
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
    for (const type of [
      "coordinate",
      "duckdb",
      "cad",
      "lidar",
      "raster",
    ] as const) {
      workers.register(type, STUB_WORKER);
    }

    enableMainThreadParseGuard();
    workers.registerImportWorker("geojson", IMPORT_WORKER_URLS.geojson);
    workers.registerImportWorker("csv", IMPORT_WORKER_URLS.csv);
    workers.registerImportWorker("excel", IMPORT_WORKER_URLS.excel);
    workers.registerImportWorker("kml", IMPORT_WORKER_URLS.kml);
    workers.registerImportWorker("gpx", IMPORT_WORKER_URLS.gpx);
    workers.registerImportWorker("topojson", IMPORT_WORKER_URLS.topojson);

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
    });

    const plugins = new PluginRegistry(bus, commands);

    return {
      bus,
      commands,
      workers,
      plugins,
      importManager,
      importerRegistry,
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
