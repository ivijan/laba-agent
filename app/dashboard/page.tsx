import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import Dashboard from "./Dashboard";

async function DashboardContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  return <div data-auth-user-id={user.id}><Dashboard /></div>;
}

export default function DashboardPage() {
  return <Suspense fallback={<main className="dashboard-page"><p className="muted">Ładowanie…</p></main>}><DashboardContent /></Suspense>;
}
