import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import Dashboard from "./Dashboard";

async function DashboardContent() {
  if (!(await getAuthenticatedUser())) redirect("/login");
  return <Dashboard />;
}

export default function DashboardPage() {
  return <Suspense fallback={<main className="dashboard-page"><p className="muted">Ładowanie…</p></main>}><DashboardContent /></Suspense>;
}
