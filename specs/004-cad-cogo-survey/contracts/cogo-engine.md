# Contract: COGO Engine

**Package**: `@survey/cogo` | **Worker**: `cogo.worker.ts`

## CogoOp

```typescript
type CogoOp =
  | "bearing" | "azimuth"
  | "forward" | "inverse"
  | "coordinate-from-distance" | "coordinate-from-bearing"
  | "deflection"
  | "traverse" | "resection"
  | "intersection-line-line" | "intersection-line-arc"
  | "circular-curve" | "spiral-curve"
  | "offset" | "station" | "chainage";
```

## CogoEngine

```typescript
interface CogoEngine {
  run<T extends CogoOp>(op: T, input: CogoInputMap[T]): Promise<CogoResultMap[T]>;
  validate<T extends CogoOp>(op: T, input: CogoInputMap[T]): CogoValidation;
}

interface CogoValidation {
  valid: boolean;
  errors: CogoError[];
}

interface CogoResultBase {
  op: CogoOp;
  points?: CogoPoint[];
  metrics?: Record<string, number>;  // closure, precision, etc.
  legs?: TraverseLeg[];
}
```

## Key input shapes

```typescript
interface CogoInputMap {
  forward: { from: SurveyPoint; bearing: number; distance: number };
  inverse: { from: SurveyPoint; to: SurveyPoint };
  traverse: { points: SurveyPoint[]; legs: TraverseLegInput[]; adjust?: boolean };
  resection: { controls: SurveyPoint[]; observations: ResectionObs[] };
  "circular-curve": { pi: SurveyPoint; delta: number; radius: number; interval?: number };
  // ... see @survey/cogo/types.ts
}

interface SurveyPoint {
  id?: string;
  easting: number;
  northing: number;
  elevation?: number;
}
```

## Worker threshold

- Main thread: single-point ops (forward, inverse, bearing)
- Worker: traverse, resection, curve stakeout when `legs.length > 100` or `interval < 1m`

## WASM bridge

```typescript
WasmBridge.call("cogo", op, input) // when wasm module ready
```

## Events

- `cogo.completed` `{ jobId, op, metrics }`
- `cogo.failed` `{ jobId, code, message }`

## Tolerance

Reference test suite: **5 mm** horizontal at municipal VN-2000 distances (SC-003).
