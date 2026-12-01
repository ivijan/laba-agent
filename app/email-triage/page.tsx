import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import EmailTriage from "./triage";

async function EmailTriageContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  return <main className="app" data-auth-user-id={user.id}><EmailTriage /></main>;
}

export default function EmailTriagePage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><EmailTriageContent /></Suspense>;
}
