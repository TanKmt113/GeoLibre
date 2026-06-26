import type { ImportPreview, ImportUserOptions } from "@survey/core";

interface CsvOptionsPanelProps {
  preview: ImportPreview;
  onChange: (options: ImportUserOptions) => void;
}

export function CsvOptionsPanel({ preview, onChange }: CsvOptionsPanelProps) {
  const opts = preview.userOptions;
  const headers = preview.tabularPreview?.headers ?? [];

  return (
    <div className="space-y-2 border-t border-[var(--survey-border)] pt-2 text-sm">
      <label className="block">
        Delimiter
        <select
          className="mt-1 w-full rounded border px-2 py-1"
          value={opts.delimiter}
          onChange={(e) =>
            onChange({
              ...opts,
              delimiter: e.target.value as ImportUserOptions["delimiter"],
            })
          }
        >
          <option value=",">Comma</option>
          <option value=";">Semicolon</option>
          <option value="\t">Tab</option>
          <option value="|">Pipe</option>
        </select>
      </label>
      <label className="block">
        Encoding
        <select
          className="mt-1 w-full rounded border px-2 py-1"
          value={opts.encoding}
          onChange={(e) =>
            onChange({
              ...opts,
              encoding: e.target.value as ImportUserOptions["encoding"],
            })
          }
        >
          <option value="utf-8">UTF-8</option>
          <option value="ansi">ANSI (Windows-1252)</option>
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
                z: opts.columnMapping?.z,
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
                z: opts.columnMapping?.z,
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
