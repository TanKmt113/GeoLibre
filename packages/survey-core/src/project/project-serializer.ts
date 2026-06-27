export {
  serializeProject,
  deserializeProject,
  type ProjectRecord,
} from "./project-repository.js";
export {
  collectProcessingJobSummaries,
  type ProcessingJobSummary,
} from "./processing-job-summaries.js";
export { DEFAULT_DOCK_LAYOUT, DEFAULT_MAP_VIEW } from "../types/index.js";
export { DEFAULT_PROJECT_SETTINGS } from "../types/settings.js";
export { DEFAULT_SCENE_CONFIG } from "../types/phase5.js";
import type { ProjectRecord } from "./project-repository.js";
import { deserializeProject } from "./project-repository.js";

/** Apply schema 1.3.0 → 1.4.0 migration (sceneConfig, cacheBudgetMb, defaultViewMode). */
export function migrateSchema130To140(record: ProjectRecord): ProjectRecord {
  const version = record.schemaVersion ?? "1.0.0";
  const input =
    version === "1.4.0"
      ? { ...record, schemaVersion: "1.3.0" as const }
      : record;
  return deserializeProject(input);
}
