import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";
import { createSecurityClient } from "@/lib/supabase/admin";
import { recordSecurityEvent } from "@/lib/security-events";
import { getDailyTokenLimit } from "@/lib/usage-limit";
import { warsawDayBounds } from "@/lib/warsaw-day.mjs";

type EventRow = { id: number; created_at: string; user_id: string | null; user_email: string | null; kind: string; reason: string };
type UsageRow = { user_id: string; user_email: string | null; input_tokens: number | null; output_tokens: number | null };

function polishTime(value: string) {
  return new Date(value).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "short", timeStyle: "short" });
}

async function loadTodayUsage(client: ReturnType<typeof createSecurityClient>, start: string, end: string) {
  const rows: UsageRow[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("api_usage").select("user_id,user_email,input_tokens,output_tokens")
      .gte("created_at", start).lt("created_at", end).order("created_at", { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    const page = (data ?? []) as UsageRow[];
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function loadTodayAlerts(client: ReturnType<typeof createSecurityClient>, start: string, end: string) {
  const rows: Array<Pick<EventRow, "user_id" | "user_email" | "kind">> = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("security_events").select("user_id,user_email,kind")
      .gte("created_at", start).lt("created_at", end).in("kind", ["limit dzienny", "limit godzinowy"])
      .order("created_at", { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    const page = (data ?? []) as Array<Pick<EventRow, "user_id" | "user_email" | "kind">>;
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function SecurityContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user || !isAdministrator(user.email)) {
    await recordSecurityEvent(user ? { id: user.id, email: user.email } : null, "brak dostępu", "Nieuprawniona próba otwarcia panelu bezpieczeństwa.");
    return <main className="app security-shell"><section className="security-denied"><span aria-hidden="true">!</span><p className="security-eyebrow">PANEL ADMINISTRATORA</p><h1>Brak dostępu</h1><p>To miejsce jest dostępne wyłącznie dla administratorów.</p><Link className="security-back-link" href="/">Wróć do czatu</Link></section></main>;
  }

  const client = createSecurityClient();
  const day = warsawDayBounds();
  const dailyTokenLimit = getDailyTokenLimit();
  const [eventResult, alertEvents, usage] = await Promise.all([
    client.from("security_events").select("id,created_at,user_id,user_email,kind,reason").order("created_at", { ascending: false }).limit(50),
    loadTodayAlerts(client, day.start, day.end),
    loadTodayUsage(client, day.start, day.end),
  ]);
  const events = (eventResult.data ?? []) as EventRow[];
  const alerts = new Map<string, { userId: string; email: string; kinds: Set<string> }>();
  for (const event of alertEvents) {
    const key = event.user_id ?? event.user_email ?? "(brak identyfikatora)";
    const alert = alerts.get(key) ?? { userId: key, email: event.user_email ?? key, kinds: new Set<string>() };
    alert.kinds.add(event.kind);
    alerts.set(key, alert);
  }
  const topUsers = new Map<string, { userId: string; email: string; tokens: number }>();
  for (const row of usage) {
    const item = topUsers.get(row.user_id) ?? { userId: row.user_id, email: row.user_email ?? row.user_id, tokens: 0 };
    item.tokens += (row.input_tokens ?? 0) + (row.output_tokens ?? 0);
    topUsers.set(row.user_id, item);
  }
  if (dailyTokenLimit > 0) {
    for (const item of topUsers.values()) {
      if (item.tokens < dailyTokenLimit * 0.8) continue;
      const alert = alerts.get(item.userId) ?? { userId: item.userId, email: item.email, kinds: new Set<string>() };
      if (item.tokens < dailyTokenLimit) alert.kinds.add("80% limitu dziennego");
      else alert.kinds.add("limit dzienny");
      alerts.set(item.userId, alert);
    }
  }
  const hasExceededLimits = [...alerts.values()].some((alert) => alert.kinds.has("limit dzienny") || alert.kinds.has("limit godzinowy"));
  const ranked = [...topUsers.values()].sort((a, b) => b.tokens - a.tokens).slice(0, 20);
  const totalTokens = usage.reduce((sum, row) => sum + (row.input_tokens ?? 0) + (row.output_tokens ?? 0), 0);
  const highestUserTokens = ranked[0]?.tokens ?? 0;
  const remainingMinutes = Math.max(0, Math.ceil((day.resetAt.getTime() - Date.now()) / 60_000));
  const remainingTime = remainingMinutes >= 60
    ? `${Math.floor(remainingMinutes / 60)} godz. ${remainingMinutes % 60} min`
    : `${remainingMinutes} min`;
  const startTime = new Date(day.start).toLocaleTimeString("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" });
  const resetTime = day.resetAt.toLocaleTimeString("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" });
  const todayLabel = new Date().toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <main className="app security-shell">
      <div className="security-page">
        <header className="security-hero">
          <div className="security-heading">
            <p className="security-eyebrow"><span className="security-live-dot" /> PANEL ADMINISTRATORA <span className="security-eyebrow-divider">/</span> {todayLabel}</p>
            <h1>Centrum bezpieczeństwa</h1>
            <p className="security-subtitle">Przegląd limitów, zużycia tokenów i ostatnich zdarzeń.</p>
          </div>
          <Link className="security-back-link" href="/">Wróć do czatu <span aria-hidden="true">↗</span></Link>
        </header>

        <section className="security-stats" aria-label="Dzisiejsze podsumowanie">
          <article className="security-stat-card security-stat-alert">
            <div className="security-stat-top"><span>UŻYTKOWNICY Z ALERTEM</span><span className="security-stat-icon" aria-hidden="true">!</span></div>
            <strong>{alerts.size}</strong><p>{alerts.size === 1 ? "osoba wymaga uwagi" : "osób wymaga uwagi"}</p>
          </article>
          <article className="security-stat-card">
            <div className="security-stat-top"><span>WYKORZYSTANE TOKENY</span><span className="security-stat-icon" aria-hidden="true">✳</span></div>
            <strong>{totalTokens.toLocaleString("pl-PL")}</strong><p>łącznie dzisiaj · wszystkie konta</p>
          </article>
          <article className="security-stat-card">
            <div className="security-stat-top"><span>OSTATNIE ZDARZENIA</span><span className="security-stat-icon" aria-hidden="true">⌁</span></div>
            <strong>{events.length}<small> / 50</small></strong><p>najnowszych wpisów w rejestrze</p>
          </article>
        </section>

        <div className="security-day-info">
          <span className="security-day-icon" aria-hidden="true">◷</span>
          <span><strong>Bieżący dzień limitu</strong><small>{todayLabel} · od {startTime} do {resetTime} czasu polskiego</small></span>
          <span className="security-day-countdown"><strong>Odnowienie za {remainingTime}</strong><small>limit {dailyTokenLimit.toLocaleString("pl-PL")} tokenów · reset o {resetTime}</small></span>
        </div>

        <div className="security-overview-grid">
          <section className="security-panel security-alert-panel">
            <div className="security-panel-heading"><div><p className="security-section-kicker">WYMAGA UWAGI</p><h2>Dzisiejsze alerty</h2></div><span className={`security-count ${hasExceededLimits ? "has-alerts" : alerts.size ? "has-warnings" : ""}`}>{alerts.size}</span></div>
            {alerts.size ? <ul className="security-alert-list">{[...alerts.values()].map((alert) => {
              const limitReached = alert.kinds.has("limit dzienny") || alert.kinds.has("limit godzinowy");
              return <li className={limitReached ? "" : "is-warning"} key={alert.userId}><span className={`security-alert-mark ${limitReached ? "" : "is-warning"}`} aria-hidden="true">{limitReached ? "!" : "80"}</span><span className="security-alert-user"><strong>{alert.email}</strong><small>{[...alert.kinds].join(" · ")}</small></span><span className={`security-alert-status ${limitReached ? "" : "is-warning"}`}>{limitReached ? "LIMIT OSIĄGNIĘTY" : "80% LIMITU"}</span></li>;
            })}</ul> : <div className="security-empty"><span aria-hidden="true">✓</span><div><strong>Wszystko spokojnie</strong><p>Nie odnotowano dziś przekroczeń limitów.</p></div></div>}
          </section>

          <section className="security-panel security-ranking-panel">
            <div className="security-panel-heading"><div><p className="security-section-kicker">DZISIAJ</p><h2>Zużycie tokenów</h2></div><span className="security-panel-unit">TOP {ranked.length}</span></div>
            {ranked.length ? <ol className="security-ranking-list">{ranked.map((item, index) => (
              <li key={item.userId}><div className="security-ranking-info"><span className="security-rank">{String(index + 1).padStart(2, "0")}</span><strong title={item.email}>{item.email}</strong><b>{item.tokens.toLocaleString("pl-PL")}</b></div><div className="security-usage-track"><span style={{ width: `${highestUserTokens ? (item.tokens / highestUserTokens) * 100 : 0}%` }} /></div></li>
            ))}</ol> : <p className="security-muted-empty">Brak zarejestrowanego użycia dzisiaj.</p>}
          </section>
        </div>

        <section className="security-panel security-events-panel">
          <div className="security-panel-heading"><div><p className="security-section-kicker">REJESTR ZDARZEŃ</p><h2>Ostatnia aktywność</h2></div><span className="security-panel-unit">CZAS WARSZAWSKI</span></div>
          {events.length ? <div className="security-table-wrap"><table className="security-table"><thead><tr><th>DATA I GODZINA</th><th>UŻYTKOWNIK</th><th>TYP ZDARZENIA</th><th>POWÓD</th></tr></thead><tbody>{events.map((event) => (
            <tr key={event.id}><td className="security-event-time">{polishTime(event.created_at)}</td><td className="security-event-user">{event.user_email ?? "—"}</td><td><span className={`security-event-kind ${event.kind.includes("limit") ? "is-limit" : ""}`}>{event.kind}</span></td><td className="security-event-reason">{event.reason}</td></tr>
          ))}</tbody></table></div> : <div className="security-log-empty"><span aria-hidden="true">◎</span><p>Brak zdarzeń w rejestrze. Zatrzymane wejścia i odpowiedzi pojawią się tutaj.</p></div>}
        </section>
        <footer className="security-footer">Dane odświeżane przy każdym wejściu na stronę <span>•</span> Strefa czasowa: Europe/Warsaw</footer>
      </div>
    </main>
  );
}

export default function SecurityPage() {
  return <Suspense fallback={<main className="app security-shell"><div className="security-loading">Ładowanie panelu bezpieczeństwa…</div></main>}><SecurityContent /></Suspense>;
}
