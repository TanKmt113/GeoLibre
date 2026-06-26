import type {
  ImportPreview,
  ImportUserOptions,
  GeoFeature,
} from "@survey/core";

export type ImportWorkerRequest =
  | {
      kind: "preview";
      jobId: string;
      formatId: string;
      fileName?: string;
      buffer: ArrayBuffer;
      options: ImportUserOptions;
    }
  | {
      kind: "parse";
      jobId: string;
      formatId: string;
      fileName?: string;
      buffer: ArrayBuffer;
      options: ImportUserOptions;
    }
  | { kind: "cancel"; jobId: string };

export interface ImportPreviewPayload {
  preview: Omit<ImportPreview, "jobId" | "fileName" | "fileSize" | "formatId" | "userOptions">;
  features?: GeoFeature[];
}

export type ImportWorkerResponse =
  | { kind: "progress"; jobId: string; percent: number; stage: string }
  | {
      kind: "preview-result";
      jobId: string;
      payload: ImportPreviewPayload;
    }
  | {
      kind: "parse-result";
      jobId: string;
      features: GeoFeature[];
    }
  | {
      kind: "error";
      jobId: string;
      code: string;
      message: string;
    };
