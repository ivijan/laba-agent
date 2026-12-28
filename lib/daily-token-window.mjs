export function evaluateDailyTokenWindow(rows, limit, start, end) {
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  const usedTokens = rows.reduce((total, row) => {
    const createdAt = Date.parse(row.created_at);
    if (!Number.isFinite(createdAt) || createdAt < startMs || createdAt >= endMs) return total;
    return total + (row.input_tokens ?? 0) + (row.output_tokens ?? 0);
  }, 0);

  return { usedTokens, allowed: usedTokens < limit };
}
