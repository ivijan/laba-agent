import type { Metadata } from "next";
import { Suspense } from "react";
import { getAdminDashboardData } from "@/lib/admin-data";
import { getAdminPageAccess } from "@/lib/admin-page";
import { AdminDenied, AdminNav } from "@/app/admin/admin-nav";
import { AdminCharts } from "./charts";

export const metadata: Metadata = { title: "Panel administratora · Doradca sklepu z grami" };

function Metric({ title, value, source, hint }: { title: string; value: string; source: string; hint: string }) {
  return <article className="admin-metric"><div className="admin-metric-top"><span>{title}</span><b aria-hidden="true">↗</b></div><strong>{value}</strong><p>{source}</p><small>{hint}</small></article>;
}

async function AdminDashboardContent() {
  const access = await getAdminPageAccess("/admin/dashboard");
  if (!access.allowed) return <AdminDenied />;
  const data = await getAdminDashboardData();
  return <main className="app admin-shell"><div className="admin-page">
    <AdminNav active="dashboard" />
    <header className="admin-hero"><div><p className="admin-kicker">DORADCA SKLEPU Z GRAMI <span>·</span> OSTATNIE 7 DNI</p><h1>Wyniki produktu,<br /><em>dzień po dniu.</em></h1><p>Krótki przegląd kont, rozmów i zarejestrowanego użycia modelu.</p></div><div className="admin-hero-stamp"><span>OKRES</span><strong>7</strong><small>dni</small></div></header>
    <section className="admin-metrics" aria-label="Podsumowanie ostatnich siedmiu dni">
      <Metric title="Nowe konta" value={data.totals.users.toLocaleString("pl-PL")} source="Źródło: Supabase Auth · auth.users" hint={data.range} />
      <Metric title="Rozmowy" value={data.totals.conversations.toLocaleString("pl-PL")} source="Źródło: public.conversations" hint={data.range} />
      <Metric title="Tokeny" value={data.totals.tokens.toLocaleString("pl-PL")} source="Źródło: public.api_usage" hint={data.range} />
      <Metric title="Koszt · szacunek" value={data.totals.cost === null ? "brak danych" : `$${data.totals.cost.toFixed(4)}`} source="Źródło: public.api_usage · ceny w USD" hint={data.range} />
    </section>
    <AdminCharts points={data.points} />
    <p className="admin-note">Koszt jest szacunkiem według cen modelu w konfiguracji. Nie obejmuje rabatów, cache ani różnic między dostawcami.</p>
  </div></main>;
}

export default function AdminDashboardPage() {
  return <Suspense fallback={<main className="app admin-shell"><div className="admin-page">Ładowanie panelu…</div></main>}><AdminDashboardContent /></Suspense>;
}
