/** Returns true when SQL is a read-only SELECT safe for the dev console. */
export function isReadOnlySelectSql(sql: string): boolean {
  const trimmed = sql.trim();
  if (!trimmed) return false;
  const upper = trimmed.toUpperCase();
  if (!upper.startsWith("SELECT") && !upper.startsWith("WITH")) return false;
  const forbidden =
    /\b(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|COPY|ATTACH|DETACH|GRANT|REVOKE)\b/i;
  return !forbidden.test(trimmed);
}
