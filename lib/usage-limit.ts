import "server-only";
import { createUsageClient } from "@/lib/supabase/admin";
import { recordSecurityEvent } from "@/lib/security-events";
import { warsawDayBounds } from "@/lib/warsaw-day.mjs";
import { getUsageWindow } from "@/lib/usage-window.mjs";
import { evaluateDailyTokenWindow } from "@/lib/daily-token-window.mjs";

type UsageUser = { id: string; email?: string | null };
type UsageId = string | number;

export type UsageLimitResult =
  | { allowed: true; usageId: UsageId }
  | { allowed: false; status: 429 | 503; message: string };

function readLimit(variable: string, fallback: number) {
  const configured = process.env[variable];
  if (!configured?.trim()) return fallback;
  const parsed = Number(configured);
  if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error(`Nieprawidłowa zmienna ${variable}.`);
  return parsed;
}

export function getDailyTokenLimit() {
  return readLimit("DAILY_TOKEN_LIMIT", 10_000);
}

function formatReset(date: Date) {
  return date.toLocaleString("pl-PL", {
    timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short",
  });
}

function retryMinutes(oldestTimestamp?: string) {
  if (!oldestTimestamp) return 60;
  const oldest = Date.parse(oldestTimestamp);
  if (!Number.isFinite(oldest)) return 60;
  return Math.max(1, Math.ceil((oldest + 60 * 60_000 - Date.now()) / 60_000));
}

export async function checkAndRecordUsage(user: UsageUser, endpoint: string): Promise<UsageLimitResult> {
  try {
    const hourlyLimit = readLimit("RATE_LIMIT_PER_HOUR", 50);
    const dailyTokenLimit = getDailyTokenLimit();
    const now = Date.now();
    const cutoff = new Date(now - 60 * 60_000).toISOString();
    const day = warsawDayBounds(new Date(now));
    const supabase = createUsageClient();
    const { data: hourlyRows, error: hourlyError } = await supabase
      .from("api_usage").select("created_at")
      .eq("user_id", user.id).gte("created_at", cutoff)
      .order("created_at", { ascending: true }).limit(Math.max(1, hourlyLimit + 1));
    if (hourlyError) throw hourlyError;
    const window = getUsageWindow(hourlyRows ?? [], hourlyLimit, now);
    if (!window.allowed) {
      await recordSecurityEvent(user, "limit godzinowy", "Przekroczono godzinny limit wywołań.", true);
      const minutes = retryMinutes(window.oldestTimestamp);
      return { allowed: false, status: 429, message: `Godzinny limit wywołań został wykorzystany. Spróbuj ponownie za około ${minutes} min.` };
    }

    const dailyRows: Array<{ created_at: string; input_tokens: number | null; output_tokens: number | null }> = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase
        .from("api_usage").select("created_at,input_tokens,output_tokens")
        .eq("user_id", user.id).gte("created_at", day.start).lt("created_at", day.end)
        .order("created_at", { ascending: true }).range(offset, offset + 999);
      if (error) throw error;
      const page = data ?? [];
      dailyRows.push(...page);
      if (page.length < 1000) break;
    }
    const dailyUsage = evaluateDailyTokenWindow(dailyRows, dailyTokenLimit, day.start, day.end);
    if (!dailyUsage.allowed) {
      await recordSecurityEvent(user, "limit dzienny", "Przekroczono dzienny limit tokenów.", true);
      return {
        allowed: false,
        status: 429,
        message: `Dzienny limit tokenów został wykorzystany. Odnowi się ${formatReset(day.resetAt)}.` ,
      };
    }

    const { data: inserted, error: insertError } = await supabase.from("api_usage").insert({
      user_id: user.id, user_email: user.email ?? null, endpoint,
      model: null, input_tokens: 0, output_tokens: 0,
    }).select("id").single();
    if (insertError || !inserted) throw insertError ?? new Error("Nie udało się utworzyć wpisu użycia.");
    return { allowed: true, usageId: inserted.id as UsageId };
  } catch {
    console.error("Nie udało się sprawdzić ani zapisać limitu użycia.");
    return { allowed: false, status: 503, message: "Nie mogę teraz sprawdzić limitu użycia. Spróbuj ponownie później." };
  }
}

export async function recordModelUsage(
  user: UsageUser,
  usageId: UsageId,
  model: string | null | undefined,
  inputTokens: number | undefined,
  outputTokens: number | undefined,
) {
  try {
    const { error } = await createUsageClient().from("api_usage")
      .update({ model: model ?? null, input_tokens: inputTokens ?? 0, output_tokens: outputTokens ?? 0 })
      .eq("id", usageId).eq("user_id", user.id);
    if (error) throw error;
  } catch {
    console.error("Nie udało się uzupełnić wpisu użycia modelu.");
  }
}

export function usageLimitResponse(result: Exclude<UsageLimitResult, { allowed: true }>) {
  return Response.json({ error: result.message }, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
