import type { CogoResult, CogoValidation, SurveyPoint } from "../types.js";
import { deltaFromAzimuth, normalizeAzimuth, radToDeg } from "../math.js";

export interface ForwardInput {
  from: SurveyPoint;
  bearing: number;
  distance: number;
}

export interface InverseInput {
  from: SurveyPoint;
  to: SurveyPoint;
}

export function validateForward(input: ForwardInput): CogoValidation {
  if (!input.from) return err("from", "Start point required");
  if (!Number.isFinite(input.bearing)) return err("bearing", "Bearing required");
  if (!Number.isFinite(input.distance) || input.distance < 0) {
    return err("distance", "Distance must be >= 0");
  }
  return ok();
}

export function runForward(input: ForwardInput): CogoResult {
  const { dE, dN } = deltaFromAzimuth(input.bearing, input.distance);
  const to: SurveyPoint = {
    id: "computed",
    easting: input.from.easting + dE,
    northing: input.from.northing + dN,
    elevation: input.from.elevation,
  };
  return {
    op: "forward",
    points: [to],
    metrics: { bearing: input.bearing, distance: input.distance },
  };
}

export function validateInverse(input: InverseInput): CogoValidation {
  if (!input.from || !input.to) return err("from", "Two points required");
  return ok();
}

export function runInverse(input: InverseInput): CogoResult {
  const dE = input.to.easting - input.from.easting;
  const dN = input.to.northing - input.from.northing;
  const distance = Math.hypot(dE, dN);
  const bearing = normalizeAzimuth(radToDeg(Math.atan2(dE, dN)));
  return {
    op: "inverse",
    metrics: { bearing, distance, azimuth: bearing },
    points: [input.to],
  };
}

export function runBearing(input: InverseInput): CogoResult {
  const inv = runInverse(input);
  return { ...inv, op: "bearing", metrics: { bearing: inv.metrics?.bearing ?? 0 } };
}

export function runAzimuth(input: InverseInput): CogoResult {
  const inv = runInverse(input);
  return { ...inv, op: "azimuth", metrics: { azimuth: inv.metrics?.bearing ?? 0 } };
}

export function runCoordinateFromDistance(input: ForwardInput): CogoResult {
  const r = runForward(input);
  return { ...r, op: "coordinate-from-distance" };
}

export function runCoordinateFromBearing(input: ForwardInput): CogoResult {
  const r = runForward(input);
  return { ...r, op: "coordinate-from-bearing" };
}

export function runDeflection(input: {
  from: SurveyPoint;
  bearing: number;
  deflection: number;
  distance: number;
}): CogoResult {
  return {
    ...runForward({
      from: input.from,
      bearing: normalizeAzimuth(input.bearing + input.deflection),
      distance: input.distance,
    }),
    op: "deflection",
  };
}

function ok(): CogoValidation {
  return { valid: true, errors: [] };
}

function err(field: string, message: string): CogoValidation {
  return { valid: false, errors: [{ code: "INVALID_INPUT", field, message }] };
}
