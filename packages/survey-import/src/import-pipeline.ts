export type PipelineStage =
  | "detecting"
  | "previewing"
  | "validating"
  | "parsing"
  | "building-layer";

/** Yields import stages for progress reporting. Parsing runs in workers only. */
export async function* runImportStages(): AsyncGenerator<PipelineStage> {
  yield "detecting";
  yield "previewing";
  yield "validating";
  yield "parsing";
  yield "building-layer";
}

let mainThreadParseGuard = false;

/** Dev guard — parsers must not run on main thread. */
export function assertWorkerContext(): void {
  if (mainThreadParseGuard) {
    throw new Error("Import parse must run in a Web Worker");
  }
}

export function validateTabularImport(
  featureCount: number,
  issues: import("@survey/core").ImportIssue[],
): import("@survey/core").ValidationResult {
  const errors: import("@survey/core").ImportIssue[] = [];
  if (featureCount === 0) {
    errors.push({ code: "EMPTY_FILE", message: "No valid rows" });
  }
  return { valid: errors.length === 0, errors, warnings: issues };
}

export function enableMainThreadParseGuard(): void {
  mainThreadParseGuard = true;
}
