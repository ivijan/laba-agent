"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { date: string; label: string; users: number; conversations: number; inputTokens: number; outputTokens: number; cost: number | null };
type DataKey = "users" | "conversations" | "inputTokens" | "outputTokens" | "cost";
const labels: Record<DataKey, string> = { users: "Nowe konta", conversations: "Rozmowy", inputTokens: "Tokeny wejściowe", outputTokens: "Tokeny wyjściowe", cost: "Koszt · USD" };

function TooltipBox({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey?: string; value?: number | null }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="admin-chart-tooltip"><strong>{label}</strong>{payload.map((item) => {
    const key = item.dataKey as DataKey | undefined;
    if (!key) return null;
    const value = item.value === null ? "brak danych" : key === "cost" ? `$${Number(item.value ?? 0).toFixed(6)}` : Number(item.value ?? 0).toLocaleString("pl-PL");
    return <span key={key}>{labels[key]}: {value}</span>;
  })}</div>;
}

export function AdminCharts({ points, period }: { points: Point[]; period: 7 | 30 }) {
  return <section className="admin-chart-grid" aria-label={`Wykresy za ostatnie ${period} dni`}>
    <article className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading"><div><p className="admin-kicker">AKTYWNOŚĆ · {period} DNI</p><h2>Konta i rozmowy</h2></div><span className="admin-chart-unit">liczba</span></div>
      <div className="admin-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={1} initialDimension={{ width: 320, height: 235 }}><LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--admin-grid)" vertical={false} />
        <XAxis dataKey="label" interval={period === 30 ? 4 : 0} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<TooltipBox />} />
        <Line type="monotone" dataKey="users" stroke="var(--admin-accent)" strokeWidth={3} dot={period === 7 ? { r: 3 } : false} activeDot={{ r: 5 }} />
        <Line type="monotone" dataKey="conversations" stroke="var(--admin-blue)" strokeWidth={2} dot={period === 7 ? { r: 2 } : false} activeDot={{ r: 5 }} />
      </LineChart></ResponsiveContainer></div>
      <div className="admin-legend"><span><i className="is-accent" />Nowe konta</span><span><i />Rozmowy</span></div>
    </article>
    <article className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading"><div><p className="admin-kicker">ZUŻYCIE · {period} DNI</p><h2>Tokeny i koszt</h2></div><span className="admin-chart-unit">tokeny · USD</span></div>
      <div className="admin-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={1} initialDimension={{ width: 320, height: 235 }}><LineChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--admin-grid)" vertical={false} />
        <XAxis dataKey="label" interval={period === 30 ? 4 : 0} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis yAxisId="tokens" allowDecimals={false} tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis yAxisId="cost" orientation="right" tick={{ fill: "var(--admin-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<TooltipBox />} />
        <Line yAxisId="tokens" type="monotone" dataKey="inputTokens" stroke="var(--admin-blue)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
        <Line yAxisId="tokens" type="monotone" dataKey="outputTokens" stroke="var(--admin-accent)" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
        <Line yAxisId="cost" type="monotone" dataKey="cost" stroke="#d47b42" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5 }} connectNulls={false} />
      </LineChart></ResponsiveContainer></div>
      <div className="admin-legend"><span><i />Tokeny wejściowe</span><span><i className="is-accent" />Tokeny wyjściowe</span><span><i className="is-cost" />Koszt szacunkowy</span></div>
    </article>
  </section>;
}
