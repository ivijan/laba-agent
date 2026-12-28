export function getUsageWindow(
  rows: Array<{ created_at: string }>,
  limit: number,
  now: number,
): { allowed: boolean; oldestTimestamp: string | undefined };
