import {
  DEFAULT_DOCK_LAYOUT,
  DEFAULT_MAP_VIEW,
  STORAGE_PREFIX,
  PROJECT_SCHEMA_VERSION as SCHEMA,
  type DockLayout,
  type LayerNode,
  type MapViewState,
} from "../types/index.js";
import type { ProjectSettings } from "../types/settings.js";
import { DEFAULT_PROJECT_SETTINGS } from "../types/settings.js";
import type { SceneConfig } from "../types/phase5.js";
import { DEFAULT_SCENE_CONFIG } from "../types/phase5.js";
import type { LayerStateSnapshot } from "../store/cad-store.js";
import type { PrintLayout } from "../types/phase4.js";
import type { ProcessingJobSummary } from "./processing-job-summaries.js";

export interface ProjectRecord {
  id: string;
  schemaVersion: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  layers: LayerNode[];
  dockLayout: DockLayout;
  mapView: MapViewState;
  processingJobSummaries?: ProcessingJobSummary[];
  cadLayerSnapshots?: LayerStateSnapshot[];
  printLayouts?: PrintLayout[];
  cogoJobSummaries?: Array<{
    id: string;
    operation: string;
    status: string;
    createdAt: number;
  }>;
}

export interface ProjectIndexEntry {
  id: string;
  name: string;
  updatedAt: string;
}

const INDEX_KEY = `${STORAGE_PREFIX}projects:index`;

function projectKey(id: string): string {
  return `${STORAGE_PREFIX}project:${id}`;
}

export function serializeProject(state: {
  id: string;
  name: string;
  description: string;
  layers: LayerNode[];
  mapView: MapViewState;
  settings: ProjectSettings;
  dockLayout: DockLayout;
  createdAt?: string;
  processingJobSummaries?: ProcessingJobSummary[];
  printLayouts?: PrintLayout[];
}): ProjectRecord {
  const now = new Date().toISOString();
  return {
    id: state.id,
    schemaVersion: SCHEMA,
    name: state.name,
    description: state.description,
    createdAt: state.createdAt ?? now,
    updatedAt: now,
    settings: state.settings,
    layers: state.layers,
    dockLayout: state.dockLayout,
    mapView: state.mapView,
    processingJobSummaries: state.processingJobSummaries,
    printLayouts: state.printLayouts ?? [],
  };
}

export function deserializeProject(record: ProjectRecord): ProjectRecord {
  const version = record.schemaVersion ?? "1.0.0";
  if (
    version !== SCHEMA &&
    version !== "1.0.0" &&
    version !== "1.1.0" &&
    version !== "1.2.0" &&
    version !== "1.3.0"
  ) {
    throw new Error(`Unsupported schema: ${record.schemaVersion}`);
  }
  let migrated: ProjectRecord =
    version === "1.0.0" ? { ...record, schemaVersion: "1.1.0" } : record;
  if (migrated.schemaVersion === "1.1.0") {
    migrated = { ...migrated, schemaVersion: "1.2.0" };
  }
  if (migrated.schemaVersion === "1.2.0") {
    migrated = { ...migrated, schemaVersion: "1.3.0" };
  }
  if (migrated.schemaVersion === "1.3.0") {
    migrated = { ...migrated, schemaVersion: SCHEMA };
  }
  const baseSettings = migrated.settings ?? {};
  const sceneConfig: SceneConfig = {
    ...DEFAULT_SCENE_CONFIG,
    ...(baseSettings.sceneConfig ?? {}),
  };
  return {
    ...migrated,
    schemaVersion: SCHEMA,
    settings: {
      ...DEFAULT_PROJECT_SETTINGS,
      ...baseSettings,
      sceneConfig,
      cacheBudgetMb: baseSettings.cacheBudgetMb ?? 512,
      defaultViewMode: baseSettings.defaultViewMode ?? sceneConfig.viewMode,
    },
    dockLayout: { ...DEFAULT_DOCK_LAYOUT, ...migrated.dockLayout },
    mapView: { ...DEFAULT_MAP_VIEW, ...migrated.mapView },
    layers: migrated.layers.map(normalizeLayerCrsMetadata),
    processingJobSummaries: migrated.processingJobSummaries ?? [],
    cadLayerSnapshots: migrated.cadLayerSnapshots ?? [],
    printLayouts: migrated.printLayouts ?? [],
    cogoJobSummaries: migrated.cogoJobSummaries ?? [],
  };
}

/** Preserve crsAssignment / crsDetection on layer metadata (schema 1.2.0). */
function normalizeLayerCrsMetadata(layer: LayerNode): LayerNode {
  const meta = layer.metadata ?? {};
  if (!meta.crsAssignment && !meta.crsPendingWizard) return layer;
  return {
    ...layer,
    metadata: {
      ...meta,
      crsPendingWizard: meta.crsPendingWizard === true,
    },
  };
}

export class ProjectRepository {
  list(): ProjectIndexEntry[] {
    try {
      const raw = localStorage.getItem(INDEX_KEY);
      return raw ? (JSON.parse(raw) as ProjectIndexEntry[]) : [];
    } catch {
      return [];
    }
  }

  load(id: string): ProjectRecord | null {
    const raw = localStorage.getItem(projectKey(id));
    if (!raw) return null;
    return deserializeProject(JSON.parse(raw) as ProjectRecord);
  }

  save(record: ProjectRecord): void {
    try {
      localStorage.setItem(projectKey(record.id), JSON.stringify(record));
      const index = this.list().filter((e) => e.id !== record.id);
      index.unshift({
        id: record.id,
        name: record.name,
        updatedAt: record.updatedAt,
      });
      localStorage.setItem(INDEX_KEY, JSON.stringify(index));
    } catch (e) {
      if (
        e instanceof DOMException &&
        (e.name === "QuotaExceededError" || e.code === 22)
      ) {
        throw new StorageQuotaError();
      }
      throw e;
    }
  }

  delete(id: string): void {
    localStorage.removeItem(projectKey(id));
    const index = this.list().filter((e) => e.id !== id);
    localStorage.setItem(INDEX_KEY, JSON.stringify(index));
  }
}
