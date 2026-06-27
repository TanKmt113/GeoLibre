import type { createEventBus } from "@survey/core";
import {
  loadMissionFromFile,
  mergeBundle,
  parseMissionGeoJson,
} from "./mission-importer.js";
import type {
  PhotogrammetryImportBundle,
  PhotogrammetryMission,
  PhotogrammetryVisibility,
} from "./types.js";

const DEFAULT_VISIBILITY: PhotogrammetryVisibility = {
  flightLines: true,
  cameraStations: true,
  gcps: true,
  tiePoints: true,
  footprints: true,
  missionBoundary: true,
};

export interface PhotogrammetryEngineDeps {
  bus: ReturnType<typeof createEventBus>;
}

export class PhotogrammetryEngine {
  private missions = new Map<string, PhotogrammetryMission>();
  private visibility = new Map<string, PhotogrammetryVisibility>();

  constructor(private readonly deps: PhotogrammetryEngineDeps) {}

  async importFromFile(layerId: string, file: File): Promise<PhotogrammetryMission> {
    const bundle = await loadMissionFromFile(file);
    return this.import(layerId, file.name, bundle);
  }

  async importFromGeoJson(
    layerId: string,
    name: string,
    fc: GeoJSON.FeatureCollection,
  ): Promise<PhotogrammetryMission> {
    return this.import(layerId, name, parseMissionGeoJson(fc));
  }

  import(
    layerId: string,
    name: string,
    bundle: PhotogrammetryImportBundle,
  ): PhotogrammetryMission {
    const mission = mergeBundle(layerId, name, bundle);
    this.missions.set(layerId, mission);
    this.visibility.set(layerId, { ...DEFAULT_VISIBILITY });
    this.deps.bus.publish("photogrammetry.imported", {
      layerId,
      missionId: mission.id,
      photoCount: mission.stations.length,
    });
    return mission;
  }

  getMission(layerId: string): PhotogrammetryMission | null {
    return this.missions.get(layerId) ?? null;
  }

  getVisibility(layerId: string): PhotogrammetryVisibility {
    return this.visibility.get(layerId) ?? { ...DEFAULT_VISIBILITY };
  }

  setVisibility(layerId: string, flags: PhotogrammetryVisibility): void {
    const prev = this.getVisibility(layerId);
    this.visibility.set(layerId, { ...prev, ...flags });
    this.deps.bus.publish("photogrammetry.visibility", { layerId });
  }

  removeMission(layerId: string): void {
    this.missions.delete(layerId);
    this.visibility.delete(layerId);
  }
}

export function createPhotogrammetryStack(bus: ReturnType<typeof createEventBus>) {
  const engine = new PhotogrammetryEngine({ bus });
  return { engine };
}
