import type { CogoResult, CogoValidation, SurveyPoint, TraverseLegInput } from "../types.js";
import { deltaFromAzimuth } from "../math.js";

export interface TraverseInput {
  points: SurveyPoint[];
  legs: TraverseLegInput[];
  adjust?: boolean;
}

export function validateTraverse(input: TraverseInput): CogoValidation {
  if (!input.points?.length) {
    return { valid: false, errors: [{ code: "NO_POINTS", message: "Start point required" }] };
  }
  if (!input.legs?.length) {
    return { valid: false, errors: [{ code: "NO_LEGS", message: "Traverse legs required" }] };
  }
  return { valid: true, errors: [] };
}

export function runTraverse(input: TraverseInput): CogoResult {
  const start = input.points[0]!;
  const raw = computePoints(start, input.legs, input.points);
  const closure = closureMetrics(raw[0]!, raw[raw.length - 1]!);

  const points =
    input.adjust && closure.closureErrorM > 0
      ? bowditchAdjust(start, input.legs, raw, input.points)
      : raw;

  return {
    op: "traverse",
    points,
    legs: input.legs.map((leg, i) => ({
      fromId: points[i]?.id,
      toId: points[i + 1]?.id,
      bearing: leg.bearing,
      distance: leg.distance,
    })),
    metrics: {
      closureErrorM: closure.closureErrorM,
      closureBearing: closure.closureBearing,
      perimeterM: input.legs.reduce((s, l) => s + l.distance, 0),
      adjusted: input.adjust ? 1 : 0,
    },
  };
}

function computePoints(
  start: SurveyPoint,
  legs: TraverseLegInput[],
  ids: SurveyPoint[],
): SurveyPoint[] {
  const out: SurveyPoint[] = [{ ...start, id: start.id ?? ids[0]?.id ?? "P0" }];
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]!;
    const prev = out[out.length - 1]!;
    const { dE, dN } = deltaFromAzimuth(leg.bearing, leg.distance);
    out.push({
      id: ids[i + 1]?.id ?? `P${i + 1}`,
      easting: prev.easting + dE,
      northing: prev.northing + dN,
      elevation: prev.elevation,
    });
  }
  return out;
}

function closureMetrics(
  start: SurveyPoint,
  end: SurveyPoint,
): { closureErrorM: number; closureBearing: number } {
  const dE = start.easting - end.easting;
  const dN = start.northing - end.northing;
  const closureErrorM = Math.hypot(dE, dN);
  const closureBearing =
    closureErrorM < 1e-12
      ? 0
      : ((Math.atan2(dE, dN) * 180) / Math.PI + 360) % 360;
  return { closureErrorM, closureBearing };
}

function bowditchAdjust(
  start: SurveyPoint,
  legs: TraverseLegInput[],
  raw: SurveyPoint[],
  ids: SurveyPoint[],
): SurveyPoint[] {
  const perimeter = legs.reduce((s, l) => s + l.distance, 0);
  if (perimeter <= 0) return raw;

  const dE = start.easting - raw[raw.length - 1]!.easting;
  const dN = start.northing - raw[raw.length - 1]!.northing;
  const out: SurveyPoint[] = [{ ...start, id: raw[0]!.id }];
  let e = start.easting;
  let n = start.northing;

  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]!;
    const w = leg.distance / perimeter;
    const { dE: de, dN: dn } = deltaFromAzimuth(leg.bearing, leg.distance);
    e += de + dE * w;
    n += dn + dN * w;
    out.push({
      id: ids[i + 1]?.id ?? raw[i + 1]?.id ?? `P${i + 1}`,
      easting: e,
      northing: n,
    });
  }
  return out;
}
