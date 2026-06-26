import type { ImportPreview, ImportUserOptions } from "@survey/core";

interface ExcelSheetPanelProps {
  preview: ImportPreview;
  sheetNames: string[];
  onChange: (options: ImportUserOptions) => void;
}

export function ExcelSheetPanel({
  preview,
  sheetNames,
  onChange,
}: ExcelSheetPanelProps) {
  const opts = preview.userOptions;
  const headers = preview.tabularPreview?.headers ?? [];

  return (
    <div className="space-y-2 border-t border-[var(--survey-border)] pt-2 text-sm">
      <label className="block">
        Sheet
        <select
          className="mt-1 w-full rounded border px-2 py-1"
          value={opts.sheetName ?? sheetNames[0]}
          onChange={(e) => onChange({ ...opts, sheetName: e.target.value })}
        >
          {sheetNames.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        X column
        <select
          className="mt-1 w-full rounded border px-2 py-1"
          value={opts.columnMapping?.x ?? ""}
          onChange={(e) =>
            onChange({
              ...opts,
              columnMapping: {
                x: e.target.value,
                y: opts.columnMapping?.y ?? headers[1] ?? "",
              },
            })
          }
        >
          {headers.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        Y column
        <select
          className="mt-1 w-full rounded border px-2 py-1"
          value={opts.columnMapping?.y ?? ""}
          onChange={(e) =>
            onChange({
              ...opts,
              columnMapping: {
                x: opts.columnMapping?.x ?? headers[0] ?? "",
                y: e.target.value,
              },
            })
          }
        >
          {headers.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
