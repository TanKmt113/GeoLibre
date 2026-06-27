export type TerrainWorkerRequest =
  | { type: "load-dem"; jobId: string; buffer: ArrayBuffer }
  | { type: "derivative"; jobId: string; layerId: string; kind: string }
  | { type: "profile"; jobId: string; layerId: string; line: GeoJSON.LineString; stepM: number }
  | { type: "cancel"; jobId: string };

export type TerrainWorkerResponse =
  | { type: "progress"; jobId: string; percent: number }
  | { type: "dem-ready"; jobId: string; layerId: string; width: number; height: number }
  | { type: "profile-ready"; jobId: string; samples: Array<{ chainageM: number; elevationM: number }> }
  | { type: "error"; jobId: string; code: string; message: string };
