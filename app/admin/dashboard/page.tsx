import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getAdminDashboardData, type AdminDashboardPeriod } from "@/lib/admin-data";
import { getAdminPageAccess } from "@/lib/admin-page";
import { AdminDenied, AdminNav } from "@/app/admin/admin-nav";
import { AdminCharts } from "./charts";

export const metadata: Metadata = { title: "Panel administratora · Doradca sklepu z grami" };

function Metric({ title, value, source, hint, detail }: { title: string; value: string; source: string; hint: string; detail?: string }) {
  return <article className="admin-metric"><div className="admin-metric-top"><span>{title}</span><b aria-hidden="true">↗</b></div><strong>{value}</strong><p>{source}</p><small>{hint}</small>{detail && <small className="admin-metric-detail">{detail}</small>}</article>;
}

async function AdminDashboardContent({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  await connection();
  const access = await getAdminPageAccess("/admin/dashboard");
  if (!access.allowed) return <AdminDenied />;
  const params = await searchParams;
  const requestedPeriod = Array.isArray(params.period) ? params.period[0] : params.period;
  const period: AdminDashboardPeriod = requestedPeriod === "30" ? 30 : 7;
  const data = await getAdminDashboardData(period);
  const unknownCostDetail = `Wywołania bez znanej ceny: ${data.totals.unknownCostCalls.toLocaleString("pl-PL")}`;
  const costTitle = data.totals.unknownCostCalls > 0 ? "Koszt · szacunek częściowy" : "Koszt · szacunek";
  const costValue = data.totals.cost === null ? "brak danych" : `$${data.totals.cost.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;

  return <main className="app admin-shell"><div className="admin-page">
    <AdminNav active="dashboard" />
    <header className="admin-hero"><div>
      <p className="admin-kicker">DORADCA SKLEPU Z GRAMI <span>·</span> OSTATNIE {period} DNI</p>
      <h1>Wyniki produktu,<br /><em>dzień po dniu.</em></h1>
      <p>Krótki przegląd kont, rozmów i zarejestrowanego użycia modelu.</p>
      <nav className="admin-period-switch" aria-label="Wybierz okres">
        <Link aria-current={period === 7 ? "page" : undefined} href="/admin/dashboard?period=7">7 dni</Link>
        <Link aria-current={period === 30 ? "page" : undefined} href="/admin/dashboard?period=30">30 dni</Link>
      </nav>
    </div><div className="admin-hero-stamp"><span>OKRES</span><strong>{period}</strong><small>dni</small></div></header>
    <section className="admin-metrics" aria-label={`Podsumowanie ostatnich ${period} dni`}>
      <Metric title="Nowe konta" value={data.totals.users.toLocaleString("pl-PL")} source="Źródło: Supabase Auth · auth.users" hint={data.range} />
      <Metric title="Rozmowy" value={data.totals.conversations.toLocaleString("pl-PL")} source="Źródło: public.conversations" hint={data.range} />
      <Metric title="Tokeny łącznie" value={data.totals.tokens.toLocaleString("pl-PL")} source="Źródło: public.api_usage" hint={data.range} detail={`Wejście ${data.totals.inputTokens.toLocaleString("pl-PL")} · wyjście ${data.totals.outputTokens.toLocaleString("pl-PL")}`} />
      <Metric title={costTitle} value={costValue} source="Źródło: public.api_usage · ceny w USD" hint={data.range} detail={unknownCostDetail} />
    </section>
    <AdminCharts points={data.points} period={period} />
    <p className="admin-note">Koszt jest szacunkiem według cen modelu w konfiguracji. Nie obejmuje rabatów, cache ani różnic między dostawcami.</p>
  </div></main>;
}

export default function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  return <Suspense fallback={<main className="app admin-shell"><div className="admin-page">Ładowanie panelu…</div></main>}><AdminDashboardContent searchParams={searchParams} /></Suspense>;
}
