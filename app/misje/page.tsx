import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import Missions from "./missions";

async function MissionsContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  return <main className="app" data-auth-user-id={user.id}><Missions /></main>;
}

export default function MissionsPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><MissionsContent /></Suspense>;
}
