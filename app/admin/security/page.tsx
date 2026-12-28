import { Suspense } from "react";
import { connection } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";
import { createSecurityClient } from "@/lib/supabase/admin";
import { recordSecurityEvent } from "@/lib/security-events";
import { warsawDayBounds } from "@/lib/warsaw-day.mjs";

type EventRow = { id: number; created_at: string; user_email: string | null; kind: string; reason: string };
type UsageRow = { user_id: string; user_email: string | null; input_tokens: number | null; output_tokens: number | null };

function polishTime(value: string) {
  return new Date(value).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short" });
}

async function loadTodayUsage(client: ReturnType<typeof createSecurityClient>, start: string, end: string) {
  const rows: UsageRow[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("api_usage")
      .select("user_id,user_email,input_tokens,output_tokens")
      .gte("created_at", start).lt("created_at", end)
      .range(offset, offset + 999);
    if (error) throw error;
    const page = (data ?? []) as UsageRow[];
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function loadTodayAlerts(client: ReturnType<typeof createSecurityClient>, start: string, end: string) {
  const rows: Array<Pick<EventRow, "user_email" | "kind">> = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("security_events")
      .select("user_email,kind").gte("created_at", start).lt("created_at", end)
      .in("kind", ["limit dzienny", "limit godzinowy"]).range(offset, offset + 999);
    if (error) throw error;
    const page = (data ?? []) as Array<Pick<EventRow, "user_email" | "kind">>;
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function SecurityContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user || !isAdministrator(user.email)) {
    await recordSecurityEvent(user ? { id: user.id, email: user.email } : null, "brak dostępu", "Nieuprawniona próba otwarcia panelu bezpieczeństwa.");
    return <main className="app"><h1>Bezpieczeństwo</h1><p>Brak dostępu.</p></main>;
  }

  const client = createSecurityClient();
  const day = warsawDayBounds();
  const [eventResult, alertEvents, usage] = await Promise.all([
    client.from("security_events").select("id,created_at,user_email,kind,reason").order("created_at", { ascending: false }).limit(50),
    loadTodayAlerts(client, day.start, day.end),
    loadTodayUsage(client, day.start, day.end),
  ]);
  const events = (eventResult.data ?? []) as EventRow[];
  const alerts = new Map<string, { email: string; kinds: Set<string> }>();
  for (const event of alertEvents) {
    const key = event.user_email ?? "(brak e-maila)";
    const alert = alerts.get(key) ?? { email: key, kinds: new Set<string>() };
    alert.kinds.add(event.kind);
    alerts.set(key, alert);
  }
  const topUsers = new Map<string, { email: string; tokens: number }>();
  for (const row of usage) {
    const item = topUsers.get(row.user_id) ?? { email: row.user_email ?? row.user_id, tokens: 0 };
    item.tokens += (row.input_tokens ?? 0) + (row.output_tokens ?? 0);
    topUsers.set(row.user_id, item);
  }
  const ranked = [...topUsers.values()].sort((a, b) => b.tokens - a.tokens).slice(0, 20);

  return (
    <main className="app">
      <header className="login-header"><div><p className="muted">Panel administratora</p><h1>Bezpieczeństwo</h1></div><a className="header-link" href="/">Wróć do czatu</a></header>
      <section><h2>Alerty dzisiaj</h2>{alerts.size ? <ul>{[...alerts.values()].map((alert) => <li key={alert.email}>{alert.email}: {[...alert.kinds].join(", ")}</li>)}</ul> : <p>Brak przekroczeń limitów dzisiaj.</p>}</section>
      <section><h2>Najwięcej tokenów dzisiaj</h2>{ranked.length ? <ol>{ranked.map((item) => <li key={item.email}>{item.email}: {item.tokens.toLocaleString("pl-PL")} tokenów</li>)}</ol> : <p>Brak użycia dzisiaj.</p>}</section>
      <section><h2>Ostatnie zdarzenia</h2>{events.length ? <div className="table-wrap"><table><thead><tr><th>Czas (Warszawa)</th><th>Użytkownik</th><th>Rodzaj</th><th>Powód</th></tr></thead><tbody>{events.map((event) => <tr key={event.id}><td>{polishTime(event.created_at)}</td><td>{event.user_email ?? "—"}</td><td>{event.kind}</td><td>{event.reason}</td></tr>)}</tbody></table></div> : <p>Brak zdarzeń.</p>}</section>
    </main>
  );
}

export default function SecurityPage() {
  return (
    <Suspense fallback={<main className="app"><p className="muted">Ładowanie panelu bezpieczeństwa…</p></main>}>
      <SecurityContent />
    </Suspense>
  );
}
