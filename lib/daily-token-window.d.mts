export function evaluateDailyTokenWindow(
  rows: Array<{ created_at: string; input_tokens: number | null; output_tokens: number | null }>,
  limit: number,
  start: string,
  end: string,
): { usedTokens: number; allowed: boolean };
