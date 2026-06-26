import type { EventBus, SurveyEventMap, WorkerJob, WorkerType } from "@survey/core";
import type {
  ImportWorkerRequest,
  ImportWorkerResponse,
} from "./import-protocol.js";

type WorkerRequest =
  | { kind: "run"; jobId: string; type: WorkerType; payload: unknown }
  | { kind: "cancel"; jobId: string };

type WorkerResponse =
  | { kind: "progress"; jobId: string; percent: number; stage?: string }
  | { kind: "complete"; jobId: string; result: unknown }
  | { kind: "error"; jobId: string; message: string };

type Unsub = () => void;

const EMPTY_JOBS: WorkerJob[] = [];

/**
 * Routes heavy work off the main UI thread.
 * Phase 1: stub workers with mock progress.
 */
export class WorkerManager {
  private workers = new Map<WorkerType, Worker>();
  private importWorkers = new Map<string, Worker>();
  private jobs = new Map<string, WorkerJob>();
  private urls = new Map<WorkerType, string>();
  private importUrls = new Map<string, string>();
  private jobListSnapshot: WorkerJob[] = EMPTY_JOBS;
  private listeners = new Set<() => void>();

  constructor(private bus?: EventBus<SurveyEventMap>) {}

  subscribe(listener: () => void): Unsub {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private refreshJobSnapshot(): void {
    if (this.jobs.size === 0) {
      if (this.jobListSnapshot !== EMPTY_JOBS) {
        this.jobListSnapshot = EMPTY_JOBS;
        this.listeners.forEach((l) => l());
      }
      return;
    }
    this.jobListSnapshot = [...this.jobs.values()].sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    this.listeners.forEach((l) => l());
  }

  register(type: WorkerType, url: string): void {
    this.urls.set(type, url);
  }

  registerImportWorker(formatId: string, url: string): void {
    this.importUrls.set(formatId, url);
  }

  async postImport(
    formatId: string,
    request: ImportWorkerRequest,
  ): Promise<ImportWorkerResponse> {
    const worker = this.getOrCreateImportWorker(formatId);
    const jobId = request.jobId;

    if (request.kind !== "cancel") {
      const job: WorkerJob = {
        id: jobId,
        type: "import",
        status: "running",
        progress: 0,
        createdAt: Date.now(),
        formatId,
        fileName: request.fileName ?? "",
      };
      this.jobs.set(jobId, job);
      this.refreshJobSnapshot();
    }

    return new Promise((resolve, reject) => {
      const finishJob = (
        status: "completed" | "failed",
        patch: Partial<WorkerJob> = {},
      ) => {
        const existing = this.jobs.get(jobId);
        if (existing) {
          this.jobs.set(jobId, {
            ...existing,
            ...patch,
            status,
            progress: status === "completed" ? 100 : existing.progress,
            completedAt: Date.now(),
          });
          this.refreshJobSnapshot();
        }
      };

      const onMessage = (event: MessageEvent<ImportWorkerResponse>) => {
        const msg = event.data;
        if (msg.jobId !== jobId) return;

        if (msg.kind === "progress") {
          const existing = this.jobs.get(jobId);
          if (existing) {
            this.jobs.set(jobId, {
              ...existing,
              progress: msg.percent,
              stage: msg.stage,
              status: "running",
            });
            this.refreshJobSnapshot();
            this.bus?.publish("import.progress", {
              jobId,
              percent: msg.percent,
              stage: msg.stage,
            });
          }
        } else if (
          msg.kind === "preview-result" ||
          msg.kind === "parse-result"
        ) {
          cleanup();
          finishJob("completed", { progress: 100 });
          resolve(msg);
        } else if (msg.kind === "error") {
          cleanup();
          finishJob("failed", { error: msg.message });
          reject(new Error(msg.message));
        }
      };

      const onError = (event: ErrorEvent) => {
        cleanup();
        const message = event.message || "Import worker failed";
        finishJob("failed", { error: message });
        reject(new Error(message));
      };

      const cleanup = () => {
        worker.removeEventListener("message", onMessage);
        worker.removeEventListener("error", onError);
      };

      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", onError);
      worker.postMessage(request);
    });
  }

  cancelImport(jobId: string, formatId: string): void {
    const worker = this.importWorkers.get(formatId);
    worker?.postMessage({ kind: "cancel", jobId } satisfies ImportWorkerRequest);
    const job = this.jobs.get(jobId);
    if (job) {
      this.jobs.set(jobId, {
        ...job,
        status: "cancelled",
        completedAt: Date.now(),
      });
      this.refreshJobSnapshot();
    }
  }

  getJob(id: string): WorkerJob | undefined {
    return this.jobs.get(id);
  }

  listJobs(): WorkerJob[] {
    return this.jobListSnapshot;
  }

  async run(type: WorkerType, payload: unknown = {}): Promise<unknown> {
    const jobId = crypto.randomUUID();
    const job: WorkerJob = {
      id: jobId,
      type,
      status: "queued",
      progress: 0,
      createdAt: Date.now(),
    };
    this.jobs.set(jobId, job);
    this.refreshJobSnapshot();
    this.bus?.publish("worker.started", { jobId, workerType: type });

    const worker = this.getOrCreateWorker(type);
    job.status = "running";
    this.jobs.set(jobId, { ...job });
    this.refreshJobSnapshot();

    return new Promise((resolve, reject) => {
      const onMessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        if (msg.jobId !== jobId) return;
        if (msg.kind === "progress") {
          const updated = {
            ...job,
            status: "running" as const,
            progress: msg.percent,
            stage: msg.stage,
          };
          this.jobs.set(jobId, updated);
          this.refreshJobSnapshot();
          this.bus?.publish("worker.progress", {
            jobId,
            percent: msg.percent,
            stage: msg.stage,
          });
        } else if (msg.kind === "complete") {
          worker.removeEventListener("message", onMessage);
          const done = {
            ...job,
            status: "completed" as const,
            progress: 100,
            completedAt: Date.now(),
            result: msg.result,
          };
          this.jobs.set(jobId, done);
          this.refreshJobSnapshot();
          this.bus?.publish("worker.finished", { jobId, result: msg.result });
          resolve(msg.result);
        } else if (msg.kind === "error") {
          worker.removeEventListener("message", onMessage);
          const failed = {
            ...job,
            status: "failed" as const,
            completedAt: Date.now(),
            error: msg.message,
          };
          this.jobs.set(jobId, failed);
          this.refreshJobSnapshot();
          this.bus?.publish("worker.finished", {
            jobId,
            error: msg.message,
          });
          reject(new Error(msg.message));
        }
      };
      worker.addEventListener("message", onMessage);
      worker.postMessage({
        kind: "run",
        jobId,
        type,
        payload,
      } satisfies WorkerRequest);
    });
  }

  cancel(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) return;
    const worker = this.workers.get(job.type);
    worker?.postMessage({ kind: "cancel", jobId } satisfies WorkerRequest);
    this.jobs.set(jobId, { ...job, status: "cancelled", completedAt: Date.now() });
    this.refreshJobSnapshot();
  }

  private getOrCreateImportWorker(formatId: string): Worker {
    let worker = this.importWorkers.get(formatId);
    if (!worker) {
      const url = this.importUrls.get(formatId);
      if (!url) throw new Error(`No import worker for format: ${formatId}`);
      worker = new Worker(url, { type: "module" });
      this.importWorkers.set(formatId, worker);
    }
    return worker;
  }

  private getOrCreateWorker(type: WorkerType): Worker {
    let worker = this.workers.get(type);
    if (!worker) {
      const url = this.urls.get(type);
      if (!url) throw new Error(`No worker registered for type: ${type}`);
      worker = new Worker(url, { type: "module" });
      this.workers.set(type, worker);
    }
    return worker;
  }
}
