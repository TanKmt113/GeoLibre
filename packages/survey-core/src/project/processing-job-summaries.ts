import type { JobStatus, WorkerType } from "../types/index.js";
import type { ExportJob, TransformationJob, ValidationReport } from "../types/processing.js";
import type { WorkerJob } from "../types/index.js";

/** Lightweight audit trail for completed processing jobs (persisted in project). */
export interface ProcessingJobSummary {
  id: string;
  type: WorkerType | "transformation" | "validation";
  status: JobStatus;
  progress: number;
  createdAt: number;
  completedAt?: number;
  error?: string;
  layerId?: string;
  label?: string;
}

const MAX_SUMMARIES = 20;

function toSummary(job: {
  id: string;
  type: WorkerType | "transformation" | "validation";
  status: JobStatus;
  progress: number;
  createdAt: number;
  completedAt?: number;
  error?: string;
  layerId?: string;
  label?: string;
}): ProcessingJobSummary {
  return {
    id: job.id,
    type: job.type,
    status: job.status,
    progress: job.progress,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
    error: job.error,
    layerId: job.layerId,
    label: job.label,
  };
}

export function collectProcessingJobSummaries(input: {
  workerJobs?: WorkerJob[];
  transformations?: Map<string, TransformationJob>;
  exports?: Map<string, ExportJob>;
  validations?: Map<string, ValidationReport>;
  previous?: ProcessingJobSummary[];
}): ProcessingJobSummary[] {
  const merged: ProcessingJobSummary[] = [];

  for (const job of input.workerJobs ?? []) {
    if (job.status === "queued") continue;
    merged.push(
      toSummary({
        id: job.id,
        type: job.type,
        status: job.status,
        progress: job.progress,
        createdAt: job.createdAt,
        completedAt: job.completedAt,
        error: job.error,
        layerId: job.layerId,
        label: job.fileName ?? job.formatId ?? job.type,
      }),
    );
  }

  for (const job of input.transformations?.values() ?? []) {
    merged.push(
      toSummary({
        id: job.id,
        type: "transformation",
        status: job.status,
        progress: job.progress,
        createdAt: Date.now(),
        error: job.error,
        layerId: job.layerId,
        label: "coordinate transform",
      }),
    );
  }

  for (const job of input.exports?.values() ?? []) {
    merged.push(
      toSummary({
        id: job.id,
        type: "export",
        status: job.status,
        progress: job.progress,
        createdAt: Date.now(),
        layerId: job.layerId,
        label: job.fileName ?? job.format,
      }),
    );
  }

  for (const report of input.validations?.values() ?? []) {
    merged.push(
      toSummary({
        id: report.id,
        type: "validation",
        status: report.status,
        progress: report.status === "completed" ? 100 : 0,
        createdAt: Date.now(),
        layerId: report.layerId,
        label: "validation",
      }),
    );
  }

  const byId = new Map<string, ProcessingJobSummary>();
  for (const item of [...(input.previous ?? []), ...merged]) {
    byId.set(item.id, item);
  }

  return [...byId.values()]
    .sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt))
    .slice(0, MAX_SUMMARIES);
}
