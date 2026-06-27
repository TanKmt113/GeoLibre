/** Layer type discriminator for the layer tree. */
export type LayerType =
  | "basemap"
  | "vector"
  | "raster"
  | "temporary"
  | "group"
  | "folder"
  | "pointcloud"
  | "terrain"
  | "cog-raster"
  | "photogrammetry";

/** Map view state persisted with projects. */
export interface MapViewState {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
}

export type DockZone = "left" | "right" | "top" | "bottom" | "floating";

export interface PanelState {
  collapsed: boolean;
  sizePx: number;
  minSizePx: number;
  dockZone: DockZone;
}

export interface FloatingPanelState {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** User panel arrangement persisted per project. */
export interface DockLayout {
  leftSidebar: PanelState;
  rightPanel: PanelState;
  bottomBar: PanelState;
  toolbar: PanelState;
  floatingPanels: FloatingPanelState[];
}

/** Common fields for all layer nodes. */
export interface LayerNodeBase {
  id: string;
  type: LayerType;
  name: string;
  visible: boolean;
  opacity: number;
  parentId: string | null;
  order: number;
  metadata: Record<string, unknown>;
}

export interface LayerGroupNode extends LayerNodeBase {
  type: "group" | "folder";
  children: string[];
}

export type LayerNode =
  | LayerGroupNode
  | (LayerNodeBase & { type: Exclude<LayerType, "group" | "folder"> });

export const PROJECT_SCHEMA_VERSION = "1.4.0";
export const STORAGE_PREFIX = "geolibre-survey:v1:";

export const DEFAULT_MAP_VIEW: MapViewState = {
  center: [105.8342, 21.0278],
  zoom: 6,
  bearing: 0,
  pitch: 0,
};

export const DEFAULT_DOCK_LAYOUT: DockLayout = {
  leftSidebar: {
    collapsed: false,
    sizePx: 280,
    minSizePx: 200,
    dockZone: "left",
  },
  rightPanel: {
    collapsed: false,
    sizePx: 300,
    minSizePx: 200,
    dockZone: "right",
  },
  bottomBar: {
    collapsed: false,
    sizePx: 28,
    minSizePx: 28,
    dockZone: "bottom",
  },
  toolbar: {
    collapsed: false,
    sizePx: 40,
    minSizePx: 40,
    dockZone: "top",
  },
  floatingPanels: [],
};

export type WorkerType =
  | "coordinate"
  | "duckdb"
  | "transform"
  | "geometry"
  | "export"
  | "validate"
  | "cad"
  | "cogo"
  | "topology"
  | "lidar"
  | "raster"
  | "terrain"
  | "terrain-analysis"
  | "import";

export type JobStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface WorkerJob {
  id: string;
  type: WorkerType;
  status: JobStatus;
  progress: number;
  stage?: string;
  createdAt: number;
  completedAt?: number;
  error?: string;
  result?: unknown;
  /** Import jobs only */
  formatId?: string;
  fileName?: string;
  layerId?: string;
}
