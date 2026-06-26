import {
  bindProjectStore,
  CommandBus,
  createEventBus,
  useAppStore,
  useProjectStore,
} from "@survey/core";
import { PluginRegistry } from "@survey/plugins";
import { WorkerManager } from "@survey/workers";
import { helloSurveyPlugin } from "@/plugins/hello-survey";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface SurveyServices {
  bus: ReturnType<typeof createEventBus>;
  commands: CommandBus;
  workers: WorkerManager;
  plugins: PluginRegistry;
}

const ServicesContext = createContext<SurveyServices | null>(null);

export function useSurveyServices(): SurveyServices {
  const ctx = useContext(ServicesContext);
  if (!ctx) throw new Error("useSurveyServices outside provider");
  return ctx;
}

const queryClient = new QueryClient();

export function Providers({ children }: { children: ReactNode }) {
  const services = useMemo(() => {
    const bus = createEventBus();
    bindProjectStore(useProjectStore.getState());

    const commands = new CommandBus({
      bus,
      applyMutation: (fn) => fn(),
    });

    const workers = new WorkerManager(bus);
    const stubUrl = new URL("../workers/stub-worker.ts", import.meta.url).href;
    for (const type of [
      "coordinate",
      "duckdb",
      "cad",
      "lidar",
      "raster",
    ] as const) {
      workers.register(type, stubUrl);
    }

    const plugins = new PluginRegistry(bus, commands);
    void plugins.load([helloSurveyPlugin]);

    return { bus, commands, workers, plugins };
  }, []);

  const theme = useAppStore((s) => s.settings.theme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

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
