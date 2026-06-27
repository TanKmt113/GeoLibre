import type { CogoResult, SurveyPoint } from "../types.js";
import { deltaFromAzimuth, normalizeAzimuth } from "../math.js";

export function runOffset(input: {
  from: SurveyPoint;
  bearing: number;
  offset: number;
}): CogoResult {
  const side = input.offset >= 0 ? 90 : -90;
  const dist = Math.abs(input.offset);
  const { dE, dN } = deltaFromAzimuth(normalizeAzimuth(input.bearing + side), dist);
  const pt: SurveyPoint = {
    id: "offset",
    easting: input.from.easting + dE,
    northing: input.from.northing + dN,
  };
  return { op: "offset", points: [pt], metrics: { offset: input.offset } };
}

export function runStation(input: {
  start: SurveyPoint;
  bearing: number;
  chainage: number;
}): CogoResult {
  const { dE, dN } = deltaFromAzimuth(input.bearing, input.chainage);
  const pt: SurveyPoint = {
    id: "station",
    easting: input.start.easting + dE,
    northing: input.start.northing + dN,
  };
  return {
    op: "station",
    points: [pt],
    metrics: { chainage: input.chainage, bearing: input.bearing },
  };
}

export function runChainage(input: {
  start: SurveyPoint;
  end: SurveyPoint;
}): CogoResult {
  const dE = input.end.easting - input.start.easting;
  const dN = input.end.northing - input.start.northing;
  const chainage = Math.hypot(dE, dN);
  return {
    op: "chainage",
    points: [input.end],
    metrics: { chainage },
  };
}
