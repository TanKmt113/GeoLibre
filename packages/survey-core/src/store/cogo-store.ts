import { create } from "zustand";
import type { JobStatus } from "../types/index.js";

export interface CogoJobSummary {
  id: string;
  operation: string;
  status: JobStatus;
  createdAt: number;
  metrics?: Record<string, number>;
  error?: string;
  input?: Record<string, unknown>;
  result?: Record<string, unknown>;
}

const MAX_JOBS = 20;

export interface CogoStoreState {
  jobs: CogoJobSummary[];
  upsertJob: (job: CogoJobSummary) => void;
  getJob: (id: string) => CogoJobSummary | undefined;
}

export const useCogoStore = create<CogoStoreState>()((set, get) => ({
  jobs: [],

  upsertJob: (job) =>
    set((s) => {
      const filtered = s.jobs.filter((j) => j.id !== job.id);
      const jobs = [job, ...filtered].slice(0, MAX_JOBS);
      return { jobs };
    }),

  getJob: (id) => get().jobs.find((j) => j.id === id),
}));
