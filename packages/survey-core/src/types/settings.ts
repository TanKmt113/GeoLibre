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
  /** Phase 4: snap configuration persisted per project */
  snapConfig?: {
    enabled: boolean;
    toleranceM: number;
    modes: string[];
    gridSpacingM?: number;
    angleIncrement?: number;
    showGuides: boolean;
  };
  defaultPrintDpi?: number;
  measurementPersist?: boolean;
  /** Phase 5: 3D scene configuration */
  sceneConfig?: import("./phase5.js").SceneConfig;
  cacheBudgetMb?: number;
  defaultViewMode?: import("./phase5.js").ViewMode;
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
  defaultPrintDpi: 300,
  measurementPersist: false,
};
