"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { date: string; label: string; users: number; conversations: number; tokens: number; cost: number | null };

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey?: string; value?: number | null }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="admin-chart-tooltip"><strong>{label}</strong>{payload.map((item) => <span key={item.dataKey}>{item.dataKey === "cost" ? "Koszt" : item.dataKey === "users" ? "Nowe konta" : item.dataKey === "conversations" ? "Rozmowy" : "Tokeny"}: {item.value === null ? "brak danych" : Number(item.value ?? 0).toLocaleString("pl-PL")}</span>)}</div>;
}

export function AdminCharts({ points }: { points: Point[] }) {
  return <section className="admin-chart-grid" aria-label="Wykresy za ostatnie siedem dni">
    <article className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading"><div><p className="admin-kicker">AKTYWNOŚĆ · 7 DNI</p><h2>Konta i rozmowy</h2></div><span className="admin-chart-unit">liczba</span></div>
      <div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--admin-grid)" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<TooltipBox />} />
        <Line type="monotone" dataKey="users" stroke="var(--admin-accent)" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
        <Line type="monotone" dataKey="conversations" stroke="var(--admin-blue)" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 5 }} />
      </LineChart></ResponsiveContainer></div>
      <div className="admin-legend"><span><i className="is-accent" />Nowe konta</span><span><i />Rozmowy</span></div>
    </article>
    <article className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading"><div><p className="admin-kicker">ZUŻYCIE · 7 DNI</p><h2>Tokeny i koszt</h2></div><span className="admin-chart-unit">tokeny · USD</span></div>
      <div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--admin-grid)" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis yAxisId="tokens" allowDecimals={false} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis yAxisId="cost" orientation="right" tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<TooltipBox />} />
        <Line yAxisId="tokens" type="monotone" dataKey="tokens" stroke="var(--admin-blue)" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
        <Line yAxisId="cost" type="monotone" dataKey="cost" stroke="var(--admin-accent)" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 5 }} connectNulls={false} />
      </LineChart></ResponsiveContainer></div>
      <div className="admin-legend"><span><i />Tokeny</span><span><i className="is-accent" />Koszt szacunkowy w USD</span></div>
    </article>
  </section>;
}
