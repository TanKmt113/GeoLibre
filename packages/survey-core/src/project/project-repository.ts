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
import { StorageQuotaError } from "./project-errors.js";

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
  };
}

export function deserializeProject(record: ProjectRecord): ProjectRecord {
  const version = record.schemaVersion ?? "1.0.0";
  if (version !== SCHEMA && version !== "1.0.0") {
    throw new Error(`Unsupported schema: ${record.schemaVersion}`);
  }
  const migrated =
    version === "1.0.0" ? { ...record, schemaVersion: SCHEMA } : record;
  return {
    ...migrated,
    schemaVersion: SCHEMA,
    settings: { ...DEFAULT_PROJECT_SETTINGS, ...migrated.settings },
    dockLayout: { ...DEFAULT_DOCK_LAYOUT, ...migrated.dockLayout },
    mapView: { ...DEFAULT_MAP_VIEW, ...migrated.mapView },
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
