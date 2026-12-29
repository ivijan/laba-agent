import "server-only";
import type { User } from "@supabase/supabase-js";
import { createAuthAdminClient, createSecurityClient } from "@/lib/supabase/admin";
import { estimateUsageCost } from "@/lib/admin-pricing";
import { warsawDayBounds } from "@/lib/warsaw-day.mjs";

export type AdminDashboardPeriod = 7 | 30;
type DayPoint = { date: string; label: string; users: number; conversations: number; inputTokens: number; outputTokens: number; cost: number | null; costKnownCalls: number; usageCalls: number };
type UsageRow = { user_id: string; created_at: string; model: string | null; input_tokens: number | null; output_tokens: number | null };
type ConversationRow = { id: string; user_id: string; created_at: string };
type Account = { id: string; email: string; createdAt: string; lastSignInAt: string | null; bannedUntil: string | null; conversationCount: number; tokens7d: number; tokensToday: number; blockedAttempts: number };

function datesForLastDays(count: AdminDashboardPeriod, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const todayUtc = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)));
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(todayUtc);
    date.setUTCDate(date.getUTCDate() - (count - 1 - index));
    const key = date.toISOString().slice(0, 10);
    const bounds = warsawDayBounds(new Date(`${key}T12:00:00Z`));
    return { key, bounds };
  });
}

function warsawDateKey(value: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

async function loadAuthUsers() {
  const client = createAuthAdminClient();
  const users: User[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) return users;
  }
}

async function loadConversations(start: string, end: string) {
  const client = createSecurityClient();
  const rows: ConversationRow[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("conversations").select("id,user_id,created_at")
      .gte("created_at", start).lt("created_at", end).order("created_at", { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    const page = (data ?? []) as ConversationRow[];
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function loadUsage(start: string, end: string) {
  const client = createSecurityClient();
  const rows: UsageRow[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("api_usage").select("user_id,created_at,model,input_tokens,output_tokens")
      .gte("created_at", start).lt("created_at", end).order("created_at", { ascending: true }).range(offset, offset + 999);
    if (error) throw error;
    const page = (data ?? []) as UsageRow[];
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function loadBlockedAttempts() {
  const client = createSecurityClient();
  const counts = new Map<string, number>();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await client.from("security_events").select("user_id,kind")
      .in("kind", ["odrzucone wejście", "odrzucony dokument", "zatrzymana odpowiedź"]).range(offset, offset + 999);
    if (error) throw error;
    const page = data ?? [];
    for (const row of page) if (row.user_id) counts.set(row.user_id, (counts.get(row.user_id) ?? 0) + 1);
    if (page.length < 1000) return counts;
  }
}

export async function getAdminDashboardData(period: AdminDashboardPeriod = 7) {
  const days = datesForLastDays(period);
  const start = days[0].bounds.start;
  const end = days[days.length - 1].bounds.end;
  const [users, conversations, usage] = await Promise.all([
    loadAuthUsers(), loadConversations(start, end), loadUsage(start, end),
  ]);
  const points: DayPoint[] = days.map(({ key }) => ({
    date: key,
    label: new Date(`${key}T12:00:00Z`).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "short" }),
    users: 0, conversations: 0, inputTokens: 0, outputTokens: 0, cost: 0, costKnownCalls: 0, usageCalls: 0,
  }));
  const byDate = new Map(points.map((point) => [point.date, point]));
  let unknownCostCalls = 0;
  let pricedCalls = 0;
  for (const user of users) {
    const key = warsawDateKey(user.created_at);
    const point = byDate.get(key);
    if (point) point.users += 1;
  }
  for (const conversation of conversations) {
    const key = warsawDateKey(conversation.created_at);
    const point = byDate.get(key);
    if (point) point.conversations += 1;
  }
  for (const row of usage) {
    const key = warsawDateKey(row.created_at);
    const point = byDate.get(key);
    if (!point) continue;
    const input = row.input_tokens ?? 0;
    const output = row.output_tokens ?? 0;
    point.usageCalls += 1;
    point.inputTokens += input;
    point.outputTokens += output;
    const cost = estimateUsageCost(row.model, input, output);
    if (cost === null) {
      unknownCostCalls += 1;
    } else {
      pricedCalls += 1;
      point.cost = (point.cost ?? 0) + cost;
      point.costKnownCalls += 1;
    }
  }
  for (const point of points) if (point.usageCalls > 0 && point.costKnownCalls === 0) point.cost = null;
  return {
    points,
    totals: {
      users: points.reduce((sum, point) => sum + point.users, 0),
      conversations: points.reduce((sum, point) => sum + point.conversations, 0),
      inputTokens: points.reduce((sum, point) => sum + point.inputTokens, 0),
      outputTokens: points.reduce((sum, point) => sum + point.outputTokens, 0),
      tokens: points.reduce((sum, point) => sum + point.inputTokens + point.outputTokens, 0),
      cost: unknownCostCalls > 0 && pricedCalls === 0 ? null : points.reduce((sum, point) => sum + (point.cost ?? 0), 0),
      unknownCostCalls,
    },
    range: `${points[0].label} – ${points[points.length - 1].label}`,
  };
}

export async function getAdminAccounts(): Promise<Account[]> {
  const today = warsawDayBounds();
  const days = datesForLastDays(7);
  const [users, conversations, usage, blocked] = await Promise.all([
    loadAuthUsers(), loadConversations("1970-01-01T00:00:00.000Z", today.end), loadUsage(days[0].bounds.start, today.end), loadBlockedAttempts(),
  ]);
  const conversationCounts = new Map<string, number>();
  for (const row of conversations) conversationCounts.set(row.user_id, (conversationCounts.get(row.user_id) ?? 0) + 1);
  const tokens7d = new Map<string, number>();
  const tokensToday = new Map<string, number>();
  for (const row of usage) {
    const amount = (row.input_tokens ?? 0) + (row.output_tokens ?? 0);
    tokens7d.set(row.user_id, (tokens7d.get(row.user_id) ?? 0) + amount);
    if (row.created_at >= today.start && row.created_at < today.end) tokensToday.set(row.user_id, (tokensToday.get(row.user_id) ?? 0) + amount);
  }
  return users.map((user) => ({
    id: user.id, email: user.email ?? "(brak e-maila)", createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at ?? null, bannedUntil: user.banned_until ?? null,
    conversationCount: conversationCounts.get(user.id) ?? 0, tokens7d: tokens7d.get(user.id) ?? 0,
    tokensToday: tokensToday.get(user.id) ?? 0, blockedAttempts: blocked.get(user.id) ?? 0,
  }));
}
