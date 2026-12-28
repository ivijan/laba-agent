import "server-only";
import { createUsageClient } from "@/lib/supabase/admin";
import { getUsageWindow } from "@/lib/usage-window.mjs";

type UsageUser = { id: string; email?: string | null };

export type UsageLimitResult =
  | { allowed: true }
  | { allowed: false; status: 429 | 503; message: string };

function configuredLimit() {
  const configured = process.env.RATE_LIMIT_PER_HOUR;
  if (!configured?.trim()) return 50;
  const parsed = Number(configured);
  if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error("Nieprawidłowa zmienna RATE_LIMIT_PER_HOUR.");
  return parsed;
}

function retryMinutes(oldestTimestamp?: string) {
  if (!oldestTimestamp) return 60;
  const oldest = Date.parse(oldestTimestamp);
  if (!Number.isFinite(oldest)) return 60;
  return Math.max(1, Math.ceil((oldest + 60 * 60_000 - Date.now()) / 60_000));
}

export async function checkAndRecordUsage(user: UsageUser, endpoint: string): Promise<UsageLimitResult> {
  try {
    const limit = configuredLimit();
    const now = Date.now();
    const cutoff = new Date(now - 60 * 60_000).toISOString();
    const supabase = createUsageClient();
    const { data, error } = await supabase
      .from("api_usage")
      .select("created_at")
      .eq("user_id", user.id)
      .gte("created_at", cutoff)
      .order("created_at", { ascending: true })
      .limit(Math.max(1, limit + 1));

    if (error) throw error;
    const window = getUsageWindow(data ?? [], limit, now);
    if (!window.allowed) {
      const minutes = retryMinutes(window.oldestTimestamp);
      return {
        allowed: false,
        status: 429,
        message: `Osiągnięto godzinny limit wywołań. Spróbuj ponownie za około ${minutes} min.`,
      };
    }

    const { error: insertError } = await supabase.from("api_usage").insert({
      user_id: user.id,
      user_email: user.email ?? null,
      endpoint,
      model: null,
      input_tokens: 0,
      output_tokens: 0,
    });
    if (insertError) throw insertError;
    return { allowed: true };
  } catch {
    console.error("Nie udało się sprawdzić ani zapisać limitu użycia.");
    return {
      allowed: false,
      status: 503,
      message: "Nie mogę teraz sprawdzić limitu użycia. Spróbuj ponownie później.",
    };
  }
}

export function usageLimitResponse(result: Exclude<UsageLimitResult, { allowed: true }>) {
  return Response.json({ error: result.message }, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
