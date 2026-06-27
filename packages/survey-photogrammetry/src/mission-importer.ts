import type {
  CameraStation,
  PhotogrammetryImportBundle,
  PhotogrammetryMission,
} from "./types.js";

const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

function emptyFc(): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function pushFc(
  target: GeoJSON.FeatureCollection,
  feature: GeoJSON.Feature,
): void {
  target.features.push(feature);
}

function stationFromFeature(feature: GeoJSON.Feature): CameraStation | null {
  if (feature.geometry?.type !== "Point") return null;
  const coords = feature.geometry.coordinates;
  const props = feature.properties ?? {};
  const id = String(props.photoId ?? props.id ?? feature.id ?? crypto.randomUUID());
  const omega = Number(props.omega ?? 0);
  const phi = Number(props.phi ?? 0);
  const kappa = Number(props.kappa ?? 0);
  return {
    id,
    photoId: props.photoId != null ? String(props.photoId) : id,
    position: [coords[0]!, coords[1]!, coords[2] ?? 0],
    orientation: [omega, phi, kappa],
    imageUri: props.imageUri != null ? String(props.imageUri) : undefined,
    timestamp: props.timestamp != null ? String(props.timestamp) : undefined,
  };
}

function stationsFromFc(fc: GeoJSON.FeatureCollection): CameraStation[] {
  return fc.features
    .map(stationFromFeature)
    .filter((s): s is CameraStation => s != null);
}

/** Classify a mixed GeoJSON FeatureCollection by `properties.kind`. */
export function parseMissionGeoJson(
  fc: GeoJSON.FeatureCollection,
): PhotogrammetryImportBundle {
  const bundle: PhotogrammetryImportBundle = {
    flightLines: emptyFc(),
    gcps: emptyFc(),
    tiePoints: emptyFc(),
    footprints: emptyFc(),
  };
  const stations: CameraStation[] = [];

  for (const feature of fc.features) {
    const kind = String(feature.properties?.kind ?? "").toLowerCase();
    switch (kind) {
      case "flight-line":
      case "flightline":
        pushFc(bundle.flightLines!, feature);
        break;
      case "camera":
      case "camera-station":
      case "photo-center": {
        const station = stationFromFeature(feature);
        if (station) stations.push(station);
        break;
      }
      case "gcp":
        pushFc(bundle.gcps!, feature);
        break;
      case "tie-point":
      case "tiepoint":
        pushFc(bundle.tiePoints!, feature);
        break;
      case "footprint":
        pushFc(bundle.footprints!, feature);
        break;
      case "mission-boundary":
      case "boundary":
        if (feature.geometry?.type === "Polygon") {
          bundle.missionBoundary = feature.geometry;
        }
        break;
      default:
        if (feature.geometry?.type === "LineString") {
          pushFc(bundle.flightLines!, feature);
        } else if (feature.geometry?.type === "Polygon") {
          pushFc(bundle.footprints!, feature);
        } else if (feature.geometry?.type === "Point") {
          const station = stationFromFeature(feature);
          if (station) stations.push(station);
        }
    }
  }

  if (stations.length > 0) {
    bundle.cameraStations = stations;
  }

  bundle.statistics = {
    flightCount: bundle.flightLines?.features.length ?? 0,
    photoCount: stations.length,
    gcpCount: bundle.gcps?.features.length ?? 0,
  };

  return bundle;
}

/** Parse camera station CSV: id,x,y,z,omega,phi,kappa */
export function parseCameraStationCsv(text: string): CameraStation[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const header = lines[0]!.toLowerCase().split(/[,;\t]/).map((h) => h.trim());
  const idx = (name: string) => header.indexOf(name);

  const stations: CameraStation[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!.split(/[,;\t]/).map((c) => c.trim());
    const id = cols[idx("id")] ?? cols[0] ?? `IMG_${i}`;
    const x = Number(cols[idx("x")] ?? cols[1]);
    const y = Number(cols[idx("y")] ?? cols[2]);
    const z = Number(cols[idx("z")] ?? cols[3] ?? 0);
    const omega = Number(cols[idx("omega")] ?? cols[4] ?? 0);
    const phi = Number(cols[idx("phi")] ?? cols[5] ?? 0);
    const kappa = Number(cols[idx("kappa")] ?? cols[6] ?? 0);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    stations.push({
      id: String(id),
      photoId: String(id),
      position: [x, y, z],
      orientation: [omega, phi, kappa],
    });
  }
  return stations;
}

export async function loadMissionFromFile(
  file: File,
): Promise<PhotogrammetryImportBundle> {
  const name = file.name.toLowerCase();
  const text = await file.text();
  if (name.endsWith(".csv")) {
    return {
      cameraStations: parseCameraStationCsv(text),
      flightLines: EMPTY_FC,
      statistics: { photoCount: parseCameraStationCsv(text).length },
    };
  }
  const fc = JSON.parse(text) as GeoJSON.FeatureCollection;
  if (fc.type !== "FeatureCollection") {
    throw new Error("Expected GeoJSON FeatureCollection");
  }
  return parseMissionGeoJson(fc);
}

export function mergeBundle(
  layerId: string,
  name: string,
  bundle: PhotogrammetryImportBundle,
): PhotogrammetryMission {
  const stations = Array.isArray(bundle.cameraStations)
    ? bundle.cameraStations
    : bundle.cameraStations
      ? stationsFromFc(bundle.cameraStations)
      : [];

  return {
    id: `mission-${crypto.randomUUID().slice(0, 8)}`,
    layerId,
    name,
    flightLines: bundle.flightLines ?? EMPTY_FC,
    stations,
    gcps: bundle.gcps ?? EMPTY_FC,
    tiePoints: bundle.tiePoints ?? EMPTY_FC,
    footprints: bundle.footprints ?? EMPTY_FC,
    missionBoundary: bundle.missionBoundary
      ? { type: "Feature", properties: {}, geometry: bundle.missionBoundary }
      : null,
    statistics: bundle.statistics,
  };
}
