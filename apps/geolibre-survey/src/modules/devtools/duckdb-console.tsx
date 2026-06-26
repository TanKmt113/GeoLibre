import { useSurveyServices } from "@/core/providers";
import { isReadOnlySelectSql } from "@survey/duckdb";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function DuckdbConsole() {
  const { t } = useTranslation();
  const { duckdb } = useSurveyServices();
  const [sql, setSql] = useState("SELECT 1 AS ok");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const history = duckdb.query.getHistory().list().slice(-8).reverse();

  const runQuery = async () => {
    if (!isReadOnlySelectSql(sql)) {
      setError(t("devtools.sqlReadOnly", "Only read-only SELECT queries are allowed"));
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const result = await duckdb.query.query(sql);
      setRows(result.rows);
      setDurationMs(result.durationMs);
    } catch (e) {
      setRows([]);
      setDurationMs(null);
      setError(e instanceof Error ? e.message : "Query failed");
    } finally {
      setRunning(false);
    }
  };

  const columns =
    rows[0] ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-2 text-xs" data-testid="duckdb-console">
      <p className="text-[var(--survey-muted)]">
        {t("devtools.duckdbHint", "Read-only SELECT for diagnostics")}
      </p>
      <textarea
        className="h-16 w-full rounded border px-2 py-1 font-mono"
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        data-testid="duckdb-console-sql"
      />
      <div className="flex gap-2">
        <Button size="sm" disabled={running} onClick={() => void runQuery()}>
          {running ? t("devtools.running", "Running…") : t("devtools.runSql", "Run")}
        </Button>
        {durationMs !== null ? (
          <span className="self-center text-[var(--survey-muted)]">
            {durationMs.toFixed(1)} ms · {rows.length} rows
          </span>
        ) : null}
      </div>
      {error ? <p className="text-red-600">{error}</p> : null}
      {history.length > 0 ? (
        <ul className="max-h-16 overflow-auto text-[var(--survey-muted)]">
          {history.map((h, i) => (
            <li key={`${h.timestamp}-${i}`}>
              <button
                type="button"
                className="truncate text-left hover:underline"
                onClick={() => setSql(h.sql)}
              >
                {h.sql}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {rows.length > 0 ? (
        <div className="max-h-32 overflow-auto rounded border">
          <table className="w-full">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c} className="px-1 py-0.5 text-left">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 50).map((row, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c} className="px-1 py-0.5 font-mono">
                      {String(row[c] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
