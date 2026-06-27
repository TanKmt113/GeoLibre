import type { CogoOp, CogoResult, CogoValidation } from "../types.js";
import * as basic from "./basic.js";
import * as traverse from "./traverse.js";
import * as resection from "./resection.js";
import * as intersection from "./intersection.js";
import * as curves from "./curves.js";
import * as offset from "./offset.js";

export function validateCogoOp(
  op: CogoOp,
  input: Record<string, unknown>,
): CogoValidation {
  switch (op) {
    case "forward":
    case "coordinate-from-distance":
    case "coordinate-from-bearing":
      return basic.validateForward(input as basic.ForwardInput);
    case "inverse":
    case "bearing":
    case "azimuth":
      return basic.validateInverse(input as basic.InverseInput);
    case "deflection":
      return basic.validateForward({
        from: (input as { from: basic.ForwardInput["from"] }).from,
        bearing: (input as { bearing: number }).bearing,
        distance: (input as { distance: number }).distance,
      });
    case "traverse":
      return traverse.validateTraverse(input as traverse.TraverseInput);
    case "resection":
      return resection.validateResection(input as resection.ResectionInput);
    case "intersection-line-line":
      return intersection.validateLineLine(input as intersection.LineLineInput);
  }
  return { valid: true, errors: [] };
}

export function runCogoOp(op: CogoOp, input: Record<string, unknown>): CogoResult {
  switch (op) {
    case "forward":
      return basic.runForward(input as basic.ForwardInput);
    case "inverse":
      return basic.runInverse(input as basic.InverseInput);
    case "bearing":
      return basic.runBearing(input as basic.InverseInput);
    case "azimuth":
      return basic.runAzimuth(input as basic.InverseInput);
    case "coordinate-from-distance":
      return basic.runCoordinateFromDistance(input as basic.ForwardInput);
    case "coordinate-from-bearing":
      return basic.runCoordinateFromBearing(input as basic.ForwardInput);
    case "deflection":
      return basic.runDeflection(
        input as Parameters<typeof basic.runDeflection>[0],
      );
    case "traverse":
      return traverse.runTraverse(input as traverse.TraverseInput);
    case "resection":
      return resection.runResection(input as resection.ResectionInput);
    case "intersection-line-line":
      return intersection.runLineLineIntersection(
        input as intersection.LineLineInput,
      );
    case "intersection-line-arc":
      return intersection.runLineArcIntersection(
        input as intersection.LineArcInput,
      );
    case "circular-curve":
      return curves.runCircularCurve(input as curves.CircularCurveInput);
    case "spiral-curve":
      return curves.runSpiralCurve(
        input as Parameters<typeof curves.runSpiralCurve>[0],
      );
    case "offset":
      return offset.runOffset(input as Parameters<typeof offset.runOffset>[0]);
    case "station":
      return offset.runStation(input as Parameters<typeof offset.runStation>[0]);
    case "chainage":
      return offset.runChainage(
        input as Parameters<typeof offset.runChainage>[0],
      );
    default:
      throw new Error(`Unsupported COGO operation: ${op}`);
  }
}

export function estimateCogoWorkload(
  op: CogoOp,
  input: Record<string, unknown>,
): { legCount: number; pointCount: number } {
  if (op === "traverse") {
    const legs = (input as traverse.TraverseInput).legs ?? [];
    return { legCount: legs.length, pointCount: legs.length + 1 };
  }
  if (op === "circular-curve" || op === "spiral-curve") {
    return { legCount: 0, pointCount: 100 };
  }
  return { legCount: 1, pointCount: 1 };
}
