import type { CogoResult, CogoValidation, SurveyPoint } from "../types.js";
import { deltaFromAzimuth } from "../math.js";

export interface ResectionObs {
  fromControlId: string;
  bearing: number;
  distance: number;
}

export interface ResectionInput {
  controls: SurveyPoint[];
  observations: ResectionObs[];
}

export function validateResection(input: ResectionInput): CogoValidation {
  if (!input.controls?.length || input.controls.length < 2) {
    return {
      valid: false,
      errors: [{ code: "CONTROLS", message: "At least two control points required" }],
    };
  }
  if (!input.observations?.length) {
    return {
      valid: false,
      errors: [{ code: "OBS", message: "Observations required" }],
    };
  }
  return { valid: true, errors: [] };
}

/** Bearing/distance from control toward unknown station. */
export function runResection(input: ResectionInput): CogoResult {
  const candidates: SurveyPoint[] = [];
  for (const obs of input.observations) {
    const ctrl = input.controls.find((c) => c.id === obs.fromControlId);
    if (!ctrl) continue;
    const { dE, dN } = deltaFromAzimuth(obs.bearing, obs.distance);
    candidates.push({
      id: "station",
      easting: ctrl.easting - dE,
      northing: ctrl.northing - dN,
    });
  }
  if (!candidates.length) {
    throw new Error("No valid observations matched controls");
  }

  const station: SurveyPoint = {
    id: "station",
    easting: candidates.reduce((s, p) => s + p.easting, 0) / candidates.length,
    northing: candidates.reduce((s, p) => s + p.northing, 0) / candidates.length,
  };

  const residuals = candidates.map((c) =>
    Math.hypot(c.easting - station.easting, c.northing - station.northing),
  );
  const maxResidual = Math.max(...residuals, 0);

  return {
    op: "resection",
    points: [station],
    metrics: {
      observationCount: candidates.length,
      maxResidualM: maxResidual,
      meanResidualM: residuals.reduce((a, b) => a + b, 0) / residuals.length,
    },
  };
}
