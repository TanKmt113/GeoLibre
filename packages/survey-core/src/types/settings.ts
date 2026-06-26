export type ThemeMode = "light" | "dark" | "system";
export type LanguageCode = "vi" | "en";

export interface AppSettings {
  theme: ThemeMode;
  language: LanguageCode;
  performance: {
    showFps: boolean;
    enableDiagnostics: boolean;
  };
  logging: {
    debug: boolean;
    worker: boolean;
    gis: boolean;
    performance: boolean;
  };
  map: {
    defaultCenter: [number, number];
    defaultZoom: number;
  };
}

export interface ProjectSettings {
  coordinateSystemId: string;
  defaultBasemapId: string;
  autoSave: boolean;
  autoSaveIntervalMs: number;
  developerMode: boolean;
  workerPoolSize: number;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: "system",
  language: "vi",
  performance: {
    showFps: false,
    enableDiagnostics: false,
  },
  logging: {
    debug: false,
    worker: true,
    gis: true,
    performance: false,
  },
  map: {
    defaultCenter: [105.8342, 21.0278],
    defaultZoom: 6,
  },
};

export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  coordinateSystemId: "wgs84",
  defaultBasemapId: "openfreemap",
  autoSave: true,
  autoSaveIntervalMs: 30_000,
  developerMode: false,
  workerPoolSize: 2,
};
