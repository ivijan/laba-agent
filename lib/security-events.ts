import "server-only";
import { createSecurityClient } from "@/lib/supabase/admin";

export type SecurityEventKind =
  | "odrzucone wejście"
  | "odrzucony dokument"
  | "zatrzymana odpowiedź"
  | "limit godzinowy"
  | "limit dzienny"
  | "brak dostępu";

type EventUser = { id: string; email?: string | null } | null;

export async function recordSecurityEvent(
  user: EventUser,
  kind: SecurityEventKind,
  reason: string,
  deduplicate = false,
) {
  try {
    const client = createSecurityClient();
    if (deduplicate && user) {
      const { data, error } = await client.from("security_events")
        .select("id")
        .eq("user_id", user.id)
        .eq("kind", kind)
        .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString())
        .limit(1);
      if (error) throw error;
      if (data?.length) return;
    }
    const { error } = await client.from("security_events").insert({
      user_id: user?.id ?? null,
      user_email: user?.email ?? null,
      kind,
      reason: reason.slice(0, 200),
    });
    if (error) throw error;
  } catch {
    console.error("Nie udało się zapisać zdarzenia bezpieczeństwa.");
  }
}
