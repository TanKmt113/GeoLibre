import type { ImportPreview, ImportUserOptions } from "@survey/core";
import { guessColumnMapping } from "@survey/import";
import { useTranslation } from "react-i18next";

interface CsvOptionsPanelProps {
  preview: ImportPreview;
  onChange: (options: ImportUserOptions) => void;
}

export function CsvOptionsPanel({ preview, onChange }: CsvOptionsPanelProps) {
  const { t } = useTranslation();
  const opts = preview.userOptions;
  const headers = preview.tabularPreview?.headers ?? [];
  const mapping = opts.columnMapping ?? guessColumnMapping(headers);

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
        {t("import.xColumn", "X column (longitude)")}
        <select
          className="mt-1 w-full rounded border px-2 py-1"
          value={mapping.x}
          onChange={(e) =>
            onChange({
              ...opts,
              columnMapping: {
                x: e.target.value,
                y: mapping.y,
                z: mapping.z,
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
        {t("import.yColumn", "Y column (latitude)")}
        <select
          className="mt-1 w-full rounded border px-2 py-1"
          value={mapping.y}
          onChange={(e) =>
            onChange({
              ...opts,
              columnMapping: {
                x: mapping.x,
                y: e.target.value,
                z: mapping.z,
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
