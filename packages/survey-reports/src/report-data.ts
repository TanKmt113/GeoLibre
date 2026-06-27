export interface ReportData {
  title: string;
  columns: string[];
  rows: Record<string, unknown>[];
  summary?: Record<string, string | number>;
}

export const LARGE_REPORT_ROW_THRESHOLD = 10_000;
