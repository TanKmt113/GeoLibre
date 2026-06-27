export interface CameraStation {
  id: string;
  photoId?: string;
  position: [number, number, number];
  orientation: [number, number, number];
  imageUri?: string;
  timestamp?: string;
}

export interface FlightStatistics {
  flightCount?: number;
  photoCount?: number;
  gcpCount?: number;
  areaKm2?: number;
}

export interface PhotogrammetryVisibility {
  flightLines?: boolean;
  cameraStations?: boolean;
  gcps?: boolean;
  tiePoints?: boolean;
  footprints?: boolean;
  missionBoundary?: boolean;
}

export interface PhotogrammetryImportBundle {
  flightLines?: GeoJSON.FeatureCollection;
  cameraStations?: CameraStation[] | GeoJSON.FeatureCollection;
  gcps?: GeoJSON.FeatureCollection;
  tiePoints?: GeoJSON.FeatureCollection;
  footprints?: GeoJSON.FeatureCollection;
  missionBoundary?: GeoJSON.Polygon;
  statistics?: FlightStatistics;
}

export interface PhotogrammetryMission {
  id: string;
  layerId: string;
  name: string;
  flightLines: GeoJSON.FeatureCollection;
  stations: CameraStation[];
  gcps: GeoJSON.FeatureCollection;
  tiePoints: GeoJSON.FeatureCollection;
  footprints: GeoJSON.FeatureCollection;
  missionBoundary: GeoJSON.Feature | null;
  statistics?: FlightStatistics;
  crs?: string;
}

export const PHOTOGRAMMETRY_PACKAGE_VERSION = "0.1.0";
