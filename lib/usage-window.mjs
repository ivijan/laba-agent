export function getUsageWindow(rows, limit, now) {
  const cutoff = now - 60 * 60_000;
  const recentRows = rows
    .filter((row) => Date.parse(row.created_at) >= cutoff)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

  return {
    allowed: recentRows.length < limit,
    oldestTimestamp: recentRows[0]?.created_at,
  };
}
