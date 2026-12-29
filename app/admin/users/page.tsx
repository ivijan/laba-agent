import type { Metadata } from "next";
import { Suspense } from "react";
import { getAdminAccounts } from "@/lib/admin-data";
import { getAdminPageAccess } from "@/lib/admin-page";
import { AdminDenied, AdminNav } from "@/app/admin/admin-nav";
import { UserTable } from "./user-table";

export const metadata: Metadata = { title: "Użytkownicy · Panel administratora" };

async function AdminUsersContent() {
  const access = await getAdminPageAccess("/admin/users");
  if (!access.allowed) return <AdminDenied />;
  const accounts = await getAdminAccounts();
  return <main className="app admin-shell"><div className="admin-page">
    <AdminNav active="users" />
    <header className="admin-hero admin-users-hero"><div><p className="admin-kicker">ZARZĄDZANIE KONTAMI</p><h1>Użytkownicy<br /><em>i ich aktywność.</em></h1><p>Widać tu metadane kont i sumy użycia. Treść rozmów nie jest pobierana.</p></div><div className="admin-hero-stamp"><span>KONTA</span><strong>{accounts.length.toLocaleString("pl-PL")}</strong><small>łącznie</small></div></header>
    <section className="admin-panel admin-users-panel"><div className="admin-panel-heading"><div><p className="admin-kicker">KONTA I UŻYCIE</p><h2>Lista użytkowników</h2></div><span className="admin-chart-unit">Czas: Warszawa</span></div><UserTable accounts={accounts} /></section>
    <p className="admin-note">„Zablokowane próby” obejmują odrzucone wejścia, dokumenty i odpowiedzi. Stan konta pochodzi z Supabase Auth.</p>
  </div></main>;
}

export default function AdminUsersPage() {
  return <Suspense fallback={<main className="app admin-shell"><div className="admin-page">Ładowanie użytkowników…</div></main>}><AdminUsersContent /></Suspense>;
}
