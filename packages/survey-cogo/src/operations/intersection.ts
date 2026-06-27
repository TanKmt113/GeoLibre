import type { CogoResult, CogoValidation, SurveyPoint } from "../types.js";
import { degToRad, normalizeAzimuth } from "../math.js";

export interface LineLineInput {
  point1: SurveyPoint;
  bearing1: number;
  point2: SurveyPoint;
  bearing2: number;
}

export function validateLineLine(input: LineLineInput): CogoValidation {
  if (!input.point1 || !input.point2) {
    return { valid: false, errors: [{ code: "POINTS", message: "Two points required" }] };
  }
  return { valid: true, errors: [] };
}

export function runLineLineIntersection(input: LineLineInput): CogoResult {
  const b1 = degToRad(input.bearing1);
  const b2 = degToRad(input.bearing2);
  const x1 = input.point1.easting;
  const y1 = input.point1.northing;
  const x2 = input.point2.easting;
  const y2 = input.point2.northing;
  const dx1 = Math.sin(b1);
  const dy1 = Math.cos(b1);
  const dx2 = Math.sin(b2);
  const dy2 = Math.cos(b2);
  const denom = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(denom) < 1e-12) {
    throw new Error("Lines are parallel — no intersection");
  }
  const t = ((x2 - x1) * dy2 - (y2 - y1) * dx2) / denom;
  const pt: SurveyPoint = {
    id: "intersection",
    easting: x1 + t * dx1,
    northing: y1 + t * dy1,
  };
  return { op: "intersection-line-line", points: [pt] };
}

export interface LineArcInput {
  linePoint: SurveyPoint;
  bearing: number;
  center: SurveyPoint;
  radius: number;
}

export function runLineArcIntersection(input: LineArcInput): CogoResult {
  const b = degToRad(input.bearing);
  const dx = Math.sin(b);
  const dy = Math.cos(b);
  const fx = input.linePoint.easting - input.center.easting;
  const fy = input.linePoint.northing - input.center.northing;
  const a = dx * dx + dy * dy;
  const b2 = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - input.radius * input.radius;
  const disc = b2 * b2 - 4 * a * c;
  if (disc < 0) throw new Error("Line does not intersect circle");
  const sqrt = Math.sqrt(disc);
  const t1 = (-b2 + sqrt) / (2 * a);
  const pt: SurveyPoint = {
    id: "intersection",
    easting: input.linePoint.easting + t1 * dx,
    northing: input.linePoint.northing + t1 * dy,
  };
  return {
    op: "intersection-line-arc",
    points: [pt],
    metrics: { bearing: normalizeAzimuth(input.bearing), radius: input.radius },
  };
}
