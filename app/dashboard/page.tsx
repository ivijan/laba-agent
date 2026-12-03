import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { pobierzOstatniBriefing } from "@/lib/briefing";
import Dashboard from "./Dashboard";

async function DashboardContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  let briefing = null;
  try {
    briefing = await pobierzOstatniBriefing();
  } catch {
    // Panel podróżny pozostaje dostępny, jeśli wspólna tabela briefings nie jest skonfigurowana.
  }
  return <div data-auth-user-id={user.id}><Dashboard briefing={briefing} /></div>;
}

export default function DashboardPage() {
  return <Suspense fallback={<main className="dashboard-page"><p className="muted">Ładowanie…</p></main>}><DashboardContent /></Suspense>;
}
