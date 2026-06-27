import type { CogoResult, SurveyPoint } from "../types.js";
import { degToRad, normalizeAzimuth } from "../math.js";

export interface CircularCurveInput {
  pi: SurveyPoint;
  delta: number;
  radius: number;
  interval?: number;
}

export function runCircularCurve(input: CircularCurveInput): CogoResult {
  const interval = input.interval ?? 10;
  const deltaRad = degToRad(input.delta);
  const arc = Math.abs(input.radius * deltaRad);
  const steps = Math.max(2, Math.ceil(arc / interval));
  const pcBear = normalizeAzimuth(input.delta > 0 ? 0 : 180);
  const centerBear = normalizeAzimuth(pcBear + (input.delta > 0 ? 90 : -90));
  const { dE: cde, dN: cdn } = bearingDelta(centerBear, input.radius);
  const center: SurveyPoint = {
    id: "center",
    easting: input.pi.easting + cde,
    northing: input.pi.northing + cdn,
  };

  const points: SurveyPoint[] = [];
  const startAngle = Math.atan2(
    input.pi.easting - center.easting,
    input.pi.northing - center.northing,
  );
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = startAngle + deltaRad * t;
    points.push({
      id: `stk-${i}`,
      easting: center.easting + input.radius * Math.sin(ang),
      northing: center.northing + input.radius * Math.cos(ang),
    });
  }

  return {
    op: "circular-curve",
    points,
    metrics: {
      arcLengthM: arc,
      radius: input.radius,
      delta: input.delta,
      stakeCount: points.length,
    },
  };
}

export function runSpiralCurve(input: {
  start: SurveyPoint;
  bearing: number;
  length: number;
  radius: number;
  interval?: number;
}): CogoResult {
  const interval = input.interval ?? 10;
  const steps = Math.max(2, Math.ceil(input.length / interval));
  const points: SurveyPoint[] = [{ ...input.start, id: "TS" }];
  let e = input.start.easting;
  let n = input.start.northing;
  let bear = input.bearing;
  const ds = input.length / steps;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const curvature = t / input.radius;
    bear = normalizeAzimuth(bear + (curvature * ds * 180) / Math.PI);
    const { dE, dN } = bearingDelta(bear, ds);
    e += dE;
    n += dN;
    points.push({ id: `stk-${i}`, easting: e, northing: n });
  }
  return {
    op: "spiral-curve",
    points,
    metrics: { lengthM: input.length, radius: input.radius },
  };
}

function bearingDelta(bearingDeg: number, distance: number) {
  const r = degToRad(bearingDeg);
  return { dE: distance * Math.sin(r), dN: distance * Math.cos(r) };
}
