export type LogCategory = "debug" | "worker" | "gis" | "performance";

export interface LogConfig {
  debug: boolean;
  worker: boolean;
  gis: boolean;
  performance: boolean;
}

type LogFn = (message: string, ...args: unknown[]) => void;

function createCategoryLogger(
  category: LogCategory,
  config: () => LogConfig,
  fn: LogFn,
): LogFn {
  return (message: string, ...args: unknown[]) => {
    if (!config()[category]) return;
    fn(`[survey:${category}]`, message, ...args);
  };
}

/** Categorized loggers gated by AppSettings.logging. */
export class SurveyLogger {
  constructor(private getConfig: () => LogConfig) {}

  debug = createCategoryLogger("debug", () => this.getConfig(), console.debug);
  worker = createCategoryLogger("worker", () => this.getConfig(), console.info);
  gis = createCategoryLogger("gis", () => this.getConfig(), console.info);
  performance = createCategoryLogger(
    "performance",
    () => this.getConfig(),
    console.info,
  );

  error(message: string, ...args: unknown[]): void {
    console.error(`[survey:error]`, message, ...args);
  }
}

let globalLogger: SurveyLogger | null = null;

export function initLogger(getConfig: () => LogConfig): SurveyLogger {
  globalLogger = new SurveyLogger(getConfig);
  return globalLogger;
}

export function getLogger(): SurveyLogger {
  if (!globalLogger) {
    globalLogger = new SurveyLogger(() => ({
      debug: false,
      worker: true,
      gis: true,
      performance: false,
    }));
  }
  return globalLogger;
}
